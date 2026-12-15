import { Suspense, useEffect, useRef, useState } from 'react'
import { advisor, en, formatDate, formatDateYear, formatHa, formatTime, tasks } from '../copy/en'
import { useApp } from '../components/AppContext'
import { SCENARIOS } from '../data/scenarios'
import { advisorQueue, type AdvisorCase, type CaseState } from '../logic/advisor'
import { daysLeft } from '../logic/readiness'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Inline, KeyValues, Stack, Text } from '../ui/Layout'
import { StatusBadge } from '../ui/StatusBadge'
import { markOf } from '../logic/severity'
import { FarmMap, MapFallback, taskSummary } from '../components/TaskBodies'
import type { Outcome } from '../state/actions'
import { Table } from '../ui/Table'

// Dates follow the prototype clock; times are real.
const TODAY = SCENARIOS.second_year.today
const when = (iso: string) => {
  const day = iso.slice(0, 10) > TODAY ? TODAY : iso.slice(0, 10)
  return `${formatDateYear(day)}, ${formatTime(iso)}`
}

/** The national deadline is the same for everyone: show it only when it's close. */
const CLOSE_DAYS = 7
const GROUPS: CaseState[] = ['assigned', 'waiting_farmer', 'waiting_office', 'resolved']


/**
 * One case, with enough to decide without opening the application: who acts next, both values or the
 * registry record, the farmer's explanation, the deadline, and a map of the parcel when it's about land.
 * A referral moves responsibility to the record's owner; only the owner's decision resolves the case.
 */
function CaseDetail({ c }: { c: AdvisorCase }) {
  const { derived, state, dispatch, go } = useApp()
  const act = (a: 'referred' | 'asked_farmer') => dispatch({ type: 'advisor_act', caseId: c.id, act: a })
  const decide = (outcome: Outcome) => dispatch({ type: 'advisor_act', caseId: c.id, act: 'owner_decided', outcome })
  const office = en.offices[c.owner]
  const s = derived.scenario
  const inherited = s.inherited!
  const field = s.fields.find((f) => f.id === inherited.fieldId)!
  const itemId = `field_${inherited.fieldId}` as const
  const item = derived.items.find((i) => i.id === itemId)
  return (
    <Card id="case-detail" title={`${c.farmer}: ${advisor.kind[c.kind]}`} headingLevel={2}>
      <Stack gap="md">
        {/* Who owns the next action, said once; when to chase the office, once it's referred. */}
        <div>
          <Text variant="strong">{advisor.next[c.state](office)}</Text>
          {c.followUp && <Text variant="secondary">{advisor.followUp(formatDateYear(c.followUp))}</Text>}
          {c.outcome && <Text>{`${advisor.record}: ${advisor.outcome[c.outcome]}`}</Text>}
          <Text variant="small">{advisor.deadline(formatDateYear(c.deadline))}</Text>
        </div>
        <KeyValues
          items={[
            { label: advisor.record, value: advisor.parcelRecord(inherited.owner, formatHa(field.areaHa)) },
            { label: tasks.inherit.since, value: formatDateYear(inherited.recordDate) },
          ]}
        />
        {c.parcel && (
          <Suspense fallback={<MapFallback mode="preview" />}>
            <FarmMap scenario={s} parcel={c.parcel} mode="preview" label={`${advisor.kind[c.kind]}: ${c.farmer}`} />
          </Suspense>
        )}
        <div>
          <Text variant="small">{advisor.note}</Text>
          <Text>{c.note || advisor.noNote}</Text>
        </div>
        {c.reply && (
          <div>
            <Text variant="small">{advisor.reply}</Text>
            <Text>{c.reply}</Text>
          </div>
        )}
        {/* What Milan sees on his item: the same status signal and words as his application. */}
        {item && (
          <div className="flex flex-wrap items-center gap-[var(--gap-inline)]">
            <Text variant="small">{advisor.inApp}</Text>
            <StatusBadge mark={markOf(item)} />
            <Text variant="small">{taskSummary(itemId, derived, state)}</Text>
          </div>
        )}
        {/* The likely next step is primary: an official record goes to its owner; the owner's decision resolves it. */}
        {c.state === 'waiting_office' ? (
          <div className="flex flex-col gap-[var(--gap-inline)]">
            <Text variant="strong">{advisor.act.decided(office)}</Text>
            <Inline>
              {(['changed', 'kept'] as const).map((o) => (
                <Button key={o} onClick={() => decide(o)}>{advisor.outcome[o]}</Button>
              ))}
            </Inline>
          </div>
        ) : (
          c.state !== 'resolved' && (
            <Inline>
              {/* With his papers in, the land registry is next; before them, asking him is. */}
              <Button variant={c.reply ? 'primary' : 'secondary'} onClick={() => act('referred')}>{advisor.act.referred(office)}</Button>
              {c.state !== 'waiting_farmer' && !c.reply && <Button variant="primary" onClick={() => act('asked_farmer')}>{advisor.act.asked_farmer}</Button>}
            </Inline>
          )
        )}
        <div>
          <Button variant="link" onClick={() => go('welcome', `task-${itemId}`)}>{advisor.act.openApp}</Button>
        </div>
        <Table
          caption={advisor.historyTitle}
          head={[advisor.historyHead.when, advisor.historyHead.who, advisor.historyHead.what]}
          rows={c.history.map((h, i) => ({ key: `${i}`, cells: [when(h.at), h.actor, advisor.history[h.action] ?? h.action] }))}
        />
      </Stack>
    </Card>
  )
}

/** Advisor mode: only hard cases, ordered by what matters, each saying who acts next. */
export function AdvisorQueue({ initial }: { initial?: string | null }) {
  const { state, dispatch } = useApp()
  const cases = advisorQueue(state)
  const [currentId, setCurrentId] = useState(initial ?? cases[0]?.id)
  // Picked from the farmer switcher while the queue is open.
  useEffect(() => {
    if (initial) setCurrentId(initial)
  }, [initial])
  const rows = useRef<(HTMLButtonElement | null)[]>([])
  const index = Math.max(0, cases.findIndex((x) => x.id === currentId))
  const c = cases[index]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return
      const k = e.key.toLowerCase()
      if (k === 'j' || k === 'k') {
        const next = Math.max(0, Math.min(cases.length - 1, index + (k === 'j' ? 1 : -1)))
        setCurrentId(cases[next].id)
        rows.current[next]?.focus()
      } else if (k === 'o' && c) {
        dispatch({ type: 'advisor_act', caseId: c.id, act: 'opened' })
        document.getElementById('case-detail')?.focus()
      } else return
      e.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [cases, index, c, dispatch])

  return (
    <Stack gap="md">
      <header>
        <h1>{advisor.title}</h1>
        <Text variant="small">{advisor.shortcuts}</Text>
      </header>

      <div className="queue-layout">
        <section aria-label={advisor.listLabel} className="queue-list">
          {GROUPS.filter((g) => cases.some((x) => x.state === g)).map((g) => (
            <div key={g} className="queue-group">
              <h2 className="group-title">{advisor.state[g]}</h2>
              <ol className="item-list">
                {cases.map((x, i) =>
                  x.state !== g ? null : (
                    <li key={x.id} className="queue-row" data-current={i === index || undefined} data-state={x.state}>
                      <button
                        ref={(el) => (rows.current[i] = el)}
                        type="button"
                        className="queue-open"
                        aria-current={i === index ? 'true' : undefined}
                        aria-keyshortcuts="J K O"
                        onClick={() => {
                          setCurrentId(x.id)
                          dispatch({ type: 'advisor_act', caseId: x.id, act: 'opened' })
                        }}
                      >
                        <span className="queue-who">{x.farmer}</span>
                        <span>{advisor.kind[x.kind]}</span>
                        <span className="queue-state">{advisor.next[x.state](en.offices[x.owner])}</span>
                        <span className="queue-meta">
                          {[
                            x.blocksSubmission && x.state !== 'resolved' && advisor.blocks,
                            x.state !== 'resolved' && daysLeft(TODAY, x.deadline) <= CLOSE_DAYS && advisor.deadline(formatDate(x.deadline)),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </button>
                    </li>
                  ),
                )}
              </ol>
            </div>
          ))}
        </section>
        <div className="queue-detail">{c ? <CaseDetail c={c} /> : <Text variant="secondary">{advisor.empty}</Text>}</div>
      </div>
    </Stack>
  )
}
