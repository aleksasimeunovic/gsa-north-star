import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { advisor, en, evidence as evidenceCopy, formatDate, formatDateYear, formatHa, formatTime, settled, tasks } from '../copy/en'
import { useApp } from '../components/AppContext'
import { evidenceText } from '../components/Evidence'
import { SaveStatus } from '../components/SaveStatus'
import { SettledCard, WhoNext } from '../components/Settled'
import { SCENARIOS } from '../data/scenarios'
import { advisorQueue, firstName, followUpDate, type AdvisorCase, type CaseState, type HistoryLine } from '../logic/advisor'
import { evidenceFor } from '../logic/opening'
import { markOf } from '../logic/severity'
import { caseTrack } from '../logic/waiting'
import { Button } from '../ui/Button'
import { EvidenceTag } from '../ui/EvidenceTag'
import { FilePreview } from '../ui/FilePreview'
import { Icon } from '../ui/Icon'
import { Inline, KeyValues, Text } from '../ui/Layout'
import { StatusBadge } from '../ui/StatusBadge'
import { FarmMap, MapFallback } from '../components/TaskBodies'
import type { Outcome } from '../state/actions'
import { Table } from '../ui/Table'
import { Toast } from '../ui/Toast'

// Dates follow the prototype clock; times are real.
const TODAY = SCENARIOS.second_year.today
const when = (iso: string) => {
  const day = iso.slice(0, 10) > TODAY ? TODAY : iso.slice(0, 10)
  return `${formatDate(day)}, ${formatTime(iso)}`
}

const GROUPS: CaseState[] = ['assigned', 'waiting_farmer', 'waiting_office', 'resolved']

/** What she is about to do: ask the farmer, pass it to the record's owner, or write down what that owner decided. */
type Step = 'asked_farmer' | 'referred' | 'owner_decided'

/** The card the farmer has on this case, in this state: the same one on his phone and on her desk. */
function FarmerCard({ c, state }: { c: AdvisorCase; state: CaseState }) {
  const words = advisor.kind[c.kind]
  const office = en.holders[c.owner]
  const own = c.kind === 'inherited_parcel'
  return (
    <SettledCard
      who={c.owner}
      what=""
      track={caseTrack(state, c.owner)}
      line={own ? tasks.inherit.line[state] : settled.handoffLine(office, words.paper)[state]}
      rows={own ? tasks.inherit.answers[state] : settled.handoff(office, words.paper, c.blocksSubmission)[state]}
      counts={own ? tasks.inherit.counts : words.counts}
      outcome={state === 'resolved' && c.outcome ? (own ? tasks.inherit.outcome[c.outcome] : words.outcome[c.outcome]) : undefined}
    />
  )
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="case-block">
      <h3>{title}</h3>
      {children}
    </section>
  )
}

/** Only this case, in plain words; everything on the application is one tap away. */
function History({ c }: { c: AdvisorCase }) {
  const [all, setAll] = useState(false)
  const name = firstName(c.farmer)
  const more = c.activity.length > c.events.length
  const words = (h: HistoryLine) => (advisor.events[h.action] ? advisor.events[h.action](name, en.holders[c.owner]) : (advisor.history[h.action] ?? advisor.otherChange))
  return (
    <Block title={all ? advisor.activityTitle : advisor.historyTitle}>
      <Table
        caption={advisor.historyTitle}
        head={[advisor.historyHead.when, advisor.historyHead.who, advisor.historyHead.what]}
        rows={(all ? c.activity : c.events).map((h, i) => ({ key: `${i}`, cells: [when(h.at), h.actor, words(h)] }))}
      />
      {more && (
        <div>
          <Button onClick={() => setAll(!all)}>{all ? advisor.activityLess : advisor.activityMore}</Button>
        </div>
      )}
    </Block>
  )
}

/** Before it is sent: what the farmer will see, where the case goes and when she should chase it. */
function SendStep({ c, step, onSend, onCancel }: { c: AdvisorCase; step: 'asked_farmer' | 'referred'; onSend: () => void; onCancel: () => void }) {
  const name = firstName(c.farmer)
  const office = en.holders[c.owner]
  const asking = step === 'asked_farmer'
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return (
    <div className="case-step">
      <h3 ref={heading} tabIndex={-1}>{asking ? advisor.act.ask(name) : advisor.act.refer(office)}</h3>
      <p>{asking ? advisor.goesTo(name) : `${advisor.goesTo(office)}. ${advisor.followUp(formatDate(followUpDate(TODAY, c.deadline)))}`}</p>
      <Text variant="small">{advisor.willSee(name)}</Text>
      <div className="case-view">
        <FarmerCard c={c} state={asking ? 'waiting_farmer' : 'waiting_office'} />
      </div>
      <Inline>
        <Button variant="primary" onClick={onSend}>{advisor.act.send}</Button>
        <Button onClick={onCancel}>{advisor.act.cancel}</Button>
      </Inline>
    </div>
  )
}

/** The record's owner has answered: what they decided, in the case's own words. Only this resolves a case. */
function DecideStep({ c, onDecide, onCancel }: { c: AdvisorCase; onDecide: (o: Outcome) => void; onCancel: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return (
    <div className="case-step">
      <h3 ref={heading} tabIndex={-1}>{advisor.act.decidedAsk(en.holders[c.owner])}</h3>
      <Inline>
        {(['changed', 'kept'] as const).map((o) => (
          <Button key={o} variant={o === 'changed' ? 'primary' : 'secondary'} onClick={() => onDecide(o)}>{advisor.kind[c.kind].outcome[o]}</Button>
        ))}
        <Button variant="ghost" onClick={onCancel}>{advisor.act.cancel}</Button>
      </Inline>
    </div>
  )
}

/**
 * One case, with enough to decide without opening the application: who acts next, both sides of the record,
 * the farmer's words and papers, the parcel when it's about land, and what the farmer sees. Its actions stay
 * at the bottom, one of them primary: the likely next step in this state.
 */
function CaseDetail({ c, onDone }: { c: AdvisorCase; onDone: (title: string, done?: boolean) => void }) {
  const { derived, dispatch, go } = useApp()
  const [step, setStep] = useState<Step | null>(null)
  const name = firstName(c.farmer)
  const office = en.holders[c.owner]
  const words = advisor.kind[c.kind]
  const s = derived.scenario
  const milan = c.kind === 'inherited_parcel' && s.inherited ? { inherited: s.inherited, id: `field_${s.inherited.fieldId}` as const, field: s.fields.find((f) => f.id === s.inherited!.fieldId)! } : null
  const item = milan && derived.items.find((i) => i.id === milan.id)
  const ev = milan ? evidenceFor(derived.base, milan.id) : c.facts && { kind: 'record' as const, ...c.facts.evidence }
  const act = (a: 'asked_farmer' | 'referred') => {
    dispatch({ type: 'advisor_act', caseId: c.id, act: a, note: a === 'asked_farmer' ? words.paper : undefined })
    setStep(null)
    onDone(advisor.sentTo(a === 'asked_farmer' ? name : office))
  }
  return (
    <section id="case-detail" className="case" tabIndex={-1} aria-labelledby="case-title">
      <div className="case-body">
        <header className="case-head">
          <h2 id="case-title">{c.farmer}</h2>
          <p>{words.problem}</p>
          {ev && <EvidenceTag kind={ev.kind}>{evidenceText(ev)}</EvidenceTag>}
        </header>
        <div className="case-next">
          <WhoNext track={caseTrack(c.state, c.owner)} name={name} line={advisor.next[c.state](name, office)} />
          {c.outcome && <p>{words.outcome[c.outcome]}</p>}
          <Text variant="small">
            {[c.blocksSubmission && c.state !== 'resolved' && advisor.blocks, c.followUp && advisor.followUp(formatDate(c.followUp)), advisor.deadline(formatDate(c.deadline))].filter(Boolean).join(' · ')}
          </Text>
        </div>
        <KeyValues
          items={
            milan
              ? [
                  { label: evidenceCopy.source.land_registry[0].toUpperCase() + evidenceCopy.source.land_registry.slice(1), value: c.outcome === 'changed' ? advisor.parcelNow(c.farmer, formatHa(milan.field.areaHa)) : advisor.parcelRecord(milan.inherited.owner, formatHa(milan.field.areaHa)) },
                  ...(c.outcome === 'changed' ? [] : [{ label: tasks.inherit.since, value: formatDateYear(milan.inherited.recordDate) }]),
                ]
              : [
                  { label: words.record, value: c.facts!.record },
                  { label: advisor.says(name), value: c.facts!.says },
                ]
          }
        />
        {c.parcel && (
          <div className="case-map">
            <Suspense fallback={<MapFallback mode="explore" />}>
              <FarmMap scenario={s} parcel={c.parcel} mode="explore" label={`${words.problem}: ${c.farmer}`} />
            </Suspense>
          </div>
        )}
        <Block title={advisor.note(name)}>
          <Text variant={c.note ? 'body' : 'secondary'}>{c.note || advisor.noNote(name)}</Text>
          {c.reply && <FilePreview name={c.reply} kind="decision" label={c.reply} />}
        </Block>
        <Block title={advisor.sees(name)}>
          {/* His screen, not hers: set apart, so its "you" is never read as Jelena. */}
          <div className="case-view">
            {item && (
              <div>
                <StatusBadge mark={markOf(item)} />
              </div>
            )}
            <FarmerCard c={c} state={c.state} />
          </div>
        </Block>
        <History c={c} />
      </div>
      <footer className="case-foot">
        {step === 'owner_decided' ? (
          <DecideStep
            c={c}
            onCancel={() => setStep(null)}
            onDecide={(outcome) => {
              dispatch({ type: 'advisor_act', caseId: c.id, act: 'owner_decided', outcome })
              setStep(null)
              onDone(advisor.decisionSaved, true)
            }}
          />
        ) : step ? (
          <SendStep c={c} step={step} onSend={() => act(step)} onCancel={() => setStep(null)} />
        ) : (
          <Inline>
            {c.state === 'assigned' && (
              <>
                <Button variant="primary" onClick={() => setStep('referred')}>{advisor.act.refer(office)}</Button>
                <Button onClick={() => setStep('asked_farmer')}>{advisor.act.ask(name)}</Button>
              </>
            )}
            {c.state === 'waiting_farmer' && <Button onClick={() => setStep('referred')}>{advisor.act.refer(office)}</Button>}
            {c.state === 'waiting_office' && <Button variant="primary" onClick={() => setStep('owner_decided')}>{advisor.act.decided(office)}</Button>}
            {milan && <Button variant={c.state === 'assigned' ? 'ghost' : 'secondary'} onClick={() => go('apply', `task-${milan.id}`)}>{advisor.act.openApp(name)}</Button>}
            {!milan && c.state === 'resolved' && <Text variant="secondary">{advisor.nothingLeft}</Text>}
          </Inline>
        )}
      </footer>
    </section>
  )
}

/** Advisor mode: only problems farmers sent her, hers first, each saying who acts next. The case she has open stays marked. */
export function AdvisorQueue({ initial }: { initial?: string | null }) {
  const { state, dispatch } = useApp()
  const cases = advisorQueue(state)
  const [currentId, setCurrentId] = useState(initial ?? cases[0]?.id)
  // On a phone the list and the case take turns; on a desk both are in view.
  const [showing, setShowing] = useState<'list' | 'case'>(initial ? 'case' : 'list')
  const [toast, setToast] = useState<{ n: number; title: string; caseId: string; done: boolean } | null>(null)
  // Picked from her farmers while the queue is open.
  useEffect(() => {
    if (initial) {
      setCurrentId(initial)
      setShowing('case')
    }
  }, [initial])
  const rows = useRef<Record<string, HTMLButtonElement | null>>({})
  const index = Math.max(0, cases.findIndex((x) => x.id === currentId))
  const c = cases[index]
  // The open case stays in view as it moves between groups.
  useEffect(() => {
    if (c) rows.current[c.id]?.scrollIntoView({ block: 'nearest' })
  }, [c?.id, c?.state])

  const open = (id: string) => {
    setCurrentId(id)
    setShowing('case')
    dispatch({ type: 'advisor_act', caseId: id, act: 'opened' })
    if (window.matchMedia('(max-width: 959px)').matches) window.scrollTo(0, 0)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest('input, textarea, select, dialog, [role="dialog"], [role="application"]')) return
      const k = e.key.toLowerCase()
      if (k === 'j' || k === 'k') {
        const next = cases[Math.max(0, Math.min(cases.length - 1, index + (k === 'j' ? 1 : -1)))]
        setCurrentId(next.id)
        rows.current[next.id]?.focus()
      } else if (k === 'o' && c) {
        dispatch({ type: 'advisor_act', caseId: c.id, act: 'opened' })
        document.getElementById('case-detail')?.focus()
      } else return
      e.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [cases, index, c, dispatch])

  const backToList = () => {
    setShowing('list')
    requestAnimationFrame(() => c && rows.current[c.id]?.focus())
  }

  return (
    <div className="desk" data-showing={showing}>
      <header className="desk-head">
        <h1 tabIndex={-1}>{advisor.title}</h1>
        <SaveStatus />
      </header>
      <section aria-label={advisor.listLabel} className="desk-list">
        <div className="desk-rows">
          {GROUPS.map((g) => {
            const own = cases.filter((x) => x.state === g)
            if (!own.length) return null
            return (
              <div key={g} className="queue-group">
                <h2>
                  {advisor.state[g]} <span className="queue-count">{own.length}</span>
                </h2>
                <ol>
                  {own.map((x) => (
                    <li key={x.id}>
                      <button ref={(el) => (rows.current[x.id] = el)} type="button" className="queue-row" aria-current={x.id === c?.id ? 'true' : undefined} aria-keyshortcuts="J K O" onClick={() => open(x.id)}>
                        <strong>{x.farmer}</strong>
                        <span>{advisor.kind[x.kind].problem}</span>
                        <WhoNext compact track={caseTrack(x.state, x.owner)} name={firstName(x.farmer)} />
                        <span className="queue-meta">
                          {[x.blocksSubmission && x.state !== 'resolved' && advisor.blocks, x.followUp && advisor.followUpShort(formatDate(x.followUp)), advisor.deadline(formatDate(x.deadline))].filter(Boolean).join(' · ')}
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            )
          })}
        </div>
        <p className="desk-keys">
          {advisor.shortcuts.map(([key, what]) => (
            <span key={key}>
              <kbd>{key}</kbd> {what}
            </span>
          ))}
        </p>
      </section>
      <div className="desk-back">
        <Button onClick={backToList}>
          <Icon name="back" size="sm" /> {advisor.allCases}
        </Button>
      </div>
      {c ? (
        <CaseDetail key={`${c.id}-${c.state}`} c={c} onDone={(title, done = false) => setToast({ n: (toast?.n ?? 0) + 1, title, caseId: c.id, done })} />
      ) : (
        <Text variant="secondary">
          <Icon name="info" size="sm" /> {advisor.empty}
        </Text>
      )}
      {toast && (
        <Toast
          id={toast.n}
          kind={toast.done ? 'done' : 'waiting'}
          title={toast.title}
          onClose={() => setToast(null)}
          undo={{
            label: advisor.undo,
            hint: advisor.undoHint,
            onClick: () => {
              dispatch({ type: 'undo_advisor', caseId: toast.caseId })
              setToast(null)
            },
          }}
        />
      )}
    </div>
  )
}
