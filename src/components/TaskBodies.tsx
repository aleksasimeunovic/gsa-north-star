import { lazy, Suspense, useRef, useState, type ReactNode } from 'react'
import { ask as askCopy, draw, en, formatDate, formatDateYear, formatDinars, formatHa, home, map, split, tasks, settled, upload } from '../copy/en'
import type { FieldId, Polygon } from '../data/scenarios'
import { helpState, milanCaseState, milanOutcome } from '../logic/advisor'
import { isMapChange, type Task, type TaskId } from '../logic/application'
import { riverParts } from '../logic/farm'
import { roundHa, sameLine, scaledHa } from '../logic/geometry'
import { impactOf, type Item, type ItemId, correctionOf, UNCHANGED } from '../logic/status'
import type { Confirmable, YesNo } from '../state/actions'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { Compare, Inline, Stack, Text, VisuallyHidden } from '../ui/Layout'
import { Icon } from '../ui/Icon'
import { Problem } from '../ui/Problem'
import { FilePreview, keepPicture } from '../ui/FilePreview'
import { Upload } from '../ui/Upload'
import { trackOf } from '../logic/waiting'
import { countsText, Settled, SettledCard, WhoNext } from './Settled'
import { Account, formatAccountInput } from '../ui/Account'
import { Note } from '../ui/Note'
import { StageAction } from '../ui/MapStage'
import { ChoiceButtons } from '../ui/ChoiceButtons'
import { useApp, type AppCtx } from './AppContext'
import { AskDrawer, Asked, AskedOutcome, askedLine } from './AskJelena'
import { openToEdit } from './YardTool'
import { MeasuresBody, measureSummary } from './MeasureBodies'
import { AddedBody, BoughtBody, fieldLine } from './NewField'

// Maps load only when one is shown.
export const FarmMap = lazy(() => import('./map/FarmMap'))
export const MapFallback = ({ mode, fill }: { mode: 'preview' | 'explore'; fill?: boolean }) => (
  <div className="map-frame" data-mode={mode} data-fill={fill || undefined}>
    <div className="farm-map" data-loading>{draw.loading}</div>
  </div>
)

type Derived = AppCtx['derived']

export const itemOf = (d: Derived, id: string) => d.items.find((i) => i.id === id) as Item
const about = (n: number) => formatDinars(Math.abs(Math.round(n / 100) * 100))
const YES_NO = [
  { value: 'yes' as const, label: en.yes },
  { value: 'no' as const, label: en.no },
]

/** One clear question. Once answered it shrinks to one line he can still change. */
function Question({ legend, hint, value, answer, onAnswer }: { legend: string; hint?: string; value: YesNo | null; answer?: string; onAnswer: (a: YesNo) => void }) {
  const [editing, setEditing] = useState(false)
  const line = useRef<HTMLParagraphElement>(null)
  if (value !== null && !editing) {
    return (
      <p className="answer" ref={line} tabIndex={-1}>
        <span>{legend}</span> <strong>{answer ?? (value === 'yes' ? en.yes : en.no)}</strong>{' '}
        <Button size="small" onClick={() => setEditing(true)}>
          {en.change}
          <VisuallyHidden>: {legend}</VisuallyHidden>
        </Button>
      </p>
    )
  }
  // The answer is the task's action, so it sits where every task's action sits: pinned at the bottom of the card.
  return (
    <StageAction>
      <ChoiceButtons
        legend={legend}
        hint={hint}
        options={YES_NO}
        onChoose={(a) => {
          onAnswer(a)
          setEditing(false)
          requestAnimationFrame(() => line.current?.focus())
        }}
      />
    </StageAction>
  )
}

// The action a task is for stays in view while he scrolls the card.
const Primary = ({ onClick, children }: { onClick: () => void; children: string }) => (
  <StageAction>
    <Button variant="primary" onClick={onClick}>{children}</Button>
  </StageAction>
)

function RenewalBody() {
  const { go } = useApp()
  return (
    <Stack gap="section">
      <Text>{tasks.renewal.body}</Text>
      <Primary onClick={() => go('renewal')}>{tasks.renewal.button}</Primary>
    </Stack>
  )
}

function HerdBody() {
  const { derived, state, dispatch } = useApp()
  const herd = derived.scenario.herd!
  const item = itemOf(derived, 'herd')
  const a = state.answers.herd
  const [count, setCount] = useState(a.ownCount?.toString() ?? '')
  const [error, setError] = useState<string | undefined>()
  const c = item.conflict

  const save = () => {
    const n = Number(count)
    if (count.trim() === '' || !Number.isInteger(n) || n < 0) return setError(tasks.herd.countError)
    setError(undefined)
    dispatch({ type: 'set_herd_count', count: n })
  }

  return (
    <Stack gap="section">
      {/* The same two boxes turn into the disagreement once he gives his own number. */}
      <div aria-live="polite">
        <Compare
          items={
            c
              ? [
                  { label: tasks.herd.registryShort, value: c.record },
                  { label: tasks.herd.yoursToday, value: c.his },
                ]
              : [
                  { label: tasks.herd.lastYear, value: herd.lastYearDeclared ?? '' },
                  { label: tasks.herd.registry, value: herd.registryCount },
                ]
          }
        />
      </div>
      <Note kind="tested" />
      <Question
        legend={tasks.herd.question(herd.registryCount)}
        value={a.answer}
        onAnswer={(answer) => dispatch({ type: 'answer_herd', answer })}
      />
      {a.answer === 'no' && a.ownCount === null && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          {/* The button right under the field, never pinned over it, so the field is never cut off. */}
          <Stack gap="group">
            <Field label={tasks.herd.countLabel} hint={tasks.herd.countHint} error={error} inputMode="numeric" unit={tasks.herd.countUnit} value={count} onChange={(e) => setCount(e.target.value)} />
            <div>
              <Button type="submit" variant="primary">{tasks.herd.countSave}</Button>
            </div>
          </Stack>
        </form>
      )}
      {c && (
        <>
          {/* The one exception, said as four plain answers: done, who, anything to do, what next. */}
          <Settled id="herd" />
          <Note kind="assumption" />
        </>
      )}
    </Stack>
  )
}

/**
 * Dedovina, still in his late father's name. The record is the evidence; only the land registry can change it,
 * so GSA never asks him to answer it, only who will take it there. Sent to Jelena, the same four answers as
 * the herd and the road say where it stands, in her words as she moves it; when she needs his papers, he adds
 * them here. The rest of his application doesn't wait for it.
 */
function InheritedBody() {
  const { derived, state, dispatch } = useApp()
  const s = derived.scenario
  const inh = s.inherited!
  const item = itemOf(derived, `field_${inh.fieldId}` as ItemId)
  const jelena = milanCaseState(state)
  const t = tasks.inherit
  const [asking, setAsking] = useState(false)
  const opener = useRef<HTMLElement | null>(null)
  const ask = () => {
    opener.current = document.activeElement as HTMLElement
    setAsking(true)
  }
  return (
    <Stack gap="section">
      {/* The record is the evidence for his choice; once Jelena needs a paper from him, the paper is what matters. */}
      {jelena !== 'waiting_farmer' && jelena !== 'resolved' && (
        <Compare long
          items={[
            { label: t.owner, value: t.ownerValue(inh.owner) },
            { label: t.since, value: formatDateYear(inh.recordDate) },
          ]}
        />
      )}
      {!jelena && <Text>{t.why}</Text>}
      {/* Who acts next, in every state: before he sends it as the way it goes, after it inside the card. */}
      {jelena || item.detail === 'inherit_self' ? <Settled id={item.id} /> : <WhoNext track={trackOf(item)} line={t.line.none} />}
      {(jelena || item.detail === 'inherit_self') && <Note kind="assumption" />}
      {jelena === 'waiting_farmer' && (
        // In the card's own flow, never pinned: the card above it is always whole.
        <Upload
          label={t.upload}
          hint={t.asks}
          onDone={(f) => {
            keepPicture(t.file, f)
            dispatch({ type: 'reply_to_jelena', note: t.file })
          }}
        />
      )}
      {/* Until she has done something with it, he can take it back and choose again. */}
      {jelena === 'assigned' && (
        <div>
          <Button onClick={() => dispatch({ type: 'take_back', itemId: item.id })}>{askCopy.changeMind}</Button>
        </div>
      )}
      <AskDrawer open={asking} ids={[item.id]} onClose={() => setAsking(false)} returnFocusTo={opener} />
      {!jelena &&
        (item.detail === 'inherit_self' ? (
          <div>
            <Button onClick={ask}>{t.askInstead}</Button>
          </div>
        ) : (
          <StageAction>
            <ChoiceButtons
              legend={t.question}
              options={[
                { value: 'jelena' as const, label: t.jelena },
                { value: 'self' as const, label: t.self },
              ]}
              onChoose={(v) => (v === 'jelena' ? ask() : dispatch({ type: 'answer_inherited', answer: 'self' }))}
            />
          </StageAction>
        ))}
    </Stack>
  )
}

/** Animals in the registry he didn't declare: one question decides whether there's anything to do. */
function PigsBody() {
  const { derived, state, dispatch } = useApp()
  const n = derived.scenario.pigs!.registryCount
  const a = state.answers.pigs
  return (
    <Stack gap="section">
      <Compare
        items={[
          { label: tasks.herd.lastYear, value: derived.scenario.pigs!.lastYearDeclared },
          { label: tasks.herd.registry, value: n },
        ]}
      />
      <Question
        legend={tasks.pigs.question}
        hint={tasks.pigs.hint}
        value={a.answer}
        answer={a.answer === 'yes' ? tasks.pigs.answerYes : tasks.pigs.answerNo}
        onAnswer={(answer) => dispatch({ type: 'answer_pigs', answer })}
      />
    </Stack>
  )
}

/** The facts a map change needs before he answers: the size of the strip and what it does to the payment. */
export function MapFacts({ id }: { id: 'field_river' | 'field_road' }) {
  const { derived } = useApp()
  const s = derived.scenario
  const field = s.fields.find((f) => `field_${f.id}` === id)!
  const signal = field.signal
  if (signal?.kind === 'road_strip') {
    // Once he has said how much the road took, his own outline's size.
    const took = itemOf(derived, id).paymentImpact?.reason === 'road_took_area' ? itemOf(derived, id).paymentImpact!.areaHa : signal.stripHa
    return (
      <ul className="facts">
        <li>{tasks.road.area(formatHa(field.areaHa), formatHa(roundHa(field.areaHa - took)))}</li>
        <li>{tasks.road.payment(about(impactOf(s, took, 'road_took_area').amountDinars))}</li>
      </ul>
    )
  }
  return null
}

/** Is the strip road, and what a yes does to the field and the payment: the same question on the card and on the map. */
export function RoadQuestion({ onChoose }: { onChoose: (v: YesNo | 'edit') => void }) {
  const { derived } = useApp()
  const field = derived.scenario.fields.find((f) => f.id === 'road')!
  const ha = field.signal?.kind === 'road_strip' ? field.signal.stripHa : 0
  const r = tasks.road
  return (
    <ChoiceButtons
      legend={r.question}
      hint={r.ifYes(formatHa(field.areaHa), formatHa(roundHa(field.areaHa - ha)), about(impactOf(derived.scenario, ha, 'road_took_area').amountDinars))}
      options={[
        { value: 'yes' as const, label: split.check.yes },
        { value: 'edit' as const, label: split.check.no, icon: 'edit' as const },
        { value: 'no' as const, label: r.no },
      ]}
      onChoose={onChoose}
    />
  )
}

/**
 * He says the land map is wrong about the strip. Both areas side by side, who settles it, what he has
 * to do and what happens next, in the same words as the herd. The rule is an assumption.
 */
export function RoadDispute() {
  const { derived } = useApp()
  const s = derived.scenario
  const field = s.fields.find((f) => f.id === 'road')!
  const strip = field.signal?.kind === 'road_strip' ? field.signal.stripHa : 0
  // His side: the whole field, or what his own outline of the road leaves.
  const c = itemOf(derived, 'field_road').conflict
  const left = formatHa(c?.record ?? roundHa(field.areaHa - strip))
  const whole = formatHa(c?.his ?? field.areaHa)
  return (
    <>
      <Compare
        items={[
          { label: tasks.road.landMap, value: left },
          { label: tasks.road.yours, value: whole },
        ]}
      />
      {c ? <Settled id="field_road" /> : <SettledCard who="land_registry" what={settled.what.field_road} counts={countsText({ kind: 'area', countsHa: roundHa(field.areaHa - strip), backHa: field.areaHa, lessDinars: -impactOf(s, strip, 'road_pending_correction').amountDinars })} />}
      <Note kind="assumption" />
    </>
  )
}

/** What GSA found, said in one line, with when: a possibility at most, never what it means. */
export function mapContext(s: Derived['scenario'], id: 'field_river' | 'field_road') {
  const sig = s.fields.find((f) => `field_${f.id}` === id)?.signal
  if (sig?.kind === 'road_strip') return tasks.road.context(formatDate(sig.seen))
  return tasks.river.context
}

/** The still map on a card opens the large one: the whole picture is one button, reached with the keyboard too. */
export function MapLink({ id, onOpen, children }: { id: 'field_river' | 'field_road' | 'field_bought'; onOpen: () => void; children: ReactNode }) {
  return (
    <div className="map-link">
      {children}
      <button type="button" aria-label={map.open(tasks.title[id])} onClick={onOpen} />
    </div>
  )
}

/**
 * A change on the land shows the place, not a description: a still picture of the satellite photo with
 * what changed highlighted. The river field is answered on the map, where the line is; the road's one question is
 * answered here, and the picture still opens the large map.
 */
function MapChangeCard({ id }: { id: 'field_river' | 'field_road' }) {
  const { derived, state, go, dispatch } = useApp()
  const fieldId = id.slice(6) as FieldId
  const item = itemOf(derived, id)
  const unanswered = item.detail.endsWith('_unanswered')

  return (
    <Stack gap="md">
      <figure className="map-figure">
        <MapLink id={id} onOpen={() => go('review', id)}>
          <Suspense fallback={<MapFallback mode="preview" />}>
            <FarmMap
              scenario={derived.scenario}
              focus={fieldId}
              mode="preview"
              roadStrip={roadStripOf(derived, state.answers.road.strip)}
              label={`${map.title}: ${en.fields[fieldId]}. ${mapContext(derived.scenario, id)}`}
            />
          </Suspense>
        </MapLink>
      </figure>
      {/* A yes or a no needs no other screen: the road's question is asked right under its map. */}
      {id === 'field_road' && unanswered && (
        <RoadQuestion
          onChoose={(v) => {
            if (v !== 'edit') return dispatch({ type: 'answer_road', answer: v })
            openToEdit()
            go('review', id)
          }}
        />
      )}
      {/* The strip's size and what it does to the payment, once he has answered: plain facts. */}
      {id === 'field_road' && item.status === 'complete' && <MapFacts id={id} />}
      {id === 'field_road' && item.status === 'awaiting_verification' && <RoadDispute />}
      {id !== 'field_road' && item.status === 'awaiting_verification' && (
        <>
          <Settled id={id} />
          <Note kind="assumption" />
        </>
      )}
    </Stack>
  )
}

/** His own outline of the road and its share of the land map's strip, or nothing if he kept the land map's. */
const roadStripOf = (d: Derived, strip?: Polygon) => {
  const road = d.scenario.fields.find((f) => f.id === 'road')
  const sig = road?.signal
  return strip && sig?.kind === 'road_strip' && !sameLine(strip, sig.stripPolygon) ? { polygon: strip, ha: scaledHa(sig.stripPolygon, sig.stripHa, strip, road!.polygon) } : undefined
}

/** The way into the map, beside the task's heading, so the map gets the room under it. */
export function MapReviewButton({ id }: { id: TaskId }) {
  const { derived, state, go } = useApp()
  const asked = helpState(state, id)
  if (asked && asked !== 'resolved') return null
  if (id === 'field_bought') {
    const item = itemOf(derived, id)
    const unanswered = state.answers.bought.answer === null
    const todo = item.status === 'action_required'
    return (
      <Button variant={todo ? 'primary' : 'secondary'} onClick={() => (todo && !unanswered ? go('field', 'bought') : go('review', id))}>
        {unanswered ? tasks.reviewParcel : todo ? tasks.bought.draw : en.change}
        <VisuallyHidden>: {tasks.title.field_bought}</VisuallyHidden>
      </Button>
    )
  }
  if (id !== 'field_river' && id !== 'field_road') return null
  const item = itemOf(derived, id)
  // The road is answered on its card, so the way to the map is the picture.
  if (item.detail === 'road_unanswered') return null
  const action = item.detail === 'river_needs_split' ? tasks.reviewSplit : tasks.review
  return (
    <Button variant={item.status === 'action_required' ? 'primary' : 'secondary'} onClick={() => go('review', id)}>
      {item.status === 'action_required' ? action : en.change}
      <VisuallyHidden>: {en.fields[id.slice(6) as FieldId]}</VisuallyHidden>
    </Button>
  )
}

/** Confirming something GSA already has: one button, gone once confirmed. */
function ConfirmButton({ id, what }: { id: ItemId; what: Confirmable }) {
  const { derived, dispatch } = useApp()
  if (itemOf(derived, id).status !== 'action_required') return null
  return <Primary onClick={() => dispatch({ type: 'confirm', what })}>{tasks.confirm}</Primary>
}

/**
 * His input receipts, declared again every year with new evidence: the files listed, and one tap to confirm.
 * A receipt GSA can't read is an error in its row, and sending a clearer one comes before confirming.
 */
function ReceiptsBody() {
  const { derived, dispatch } = useApp()
  const detail = itemOf(derived, 'receipts').detail
  const [replacing, setReplacing] = useState(false)
  if (detail === 'receipts_missing') {
    return (
      <Stack gap="section">
        <Text>{tasks.receipts.needed}</Text>
        <Upload label={tasks.receipts.upload} onDone={() => dispatch({ type: 'attach_document', documentId: 'input_receipts' })} />
      </Stack>
    )
  }
  const doc = derived.scenario.documents.find((d) => d.attached)
  const blurry = detail === 'receipts_unreadable' ? doc?.unreadable : undefined
  const replaced = blurry ? undefined : doc?.unreadable
  const send = (f?: File) => {
    keepPicture(doc!.unreadable!, f)
    dispatch({ type: 'attach_document', documentId: 'unreadable_receipt' })
    setReplacing(false)
  }
  return (
    <Stack gap="section">
      {/* Each file as what it is: its picture, its name, when he added it, whether GSA could read it, and a way to look at it or send another. */}
      <ul className="file-list">
        {(doc?.files ?? []).map((f) => {
          const [name, ext] = f.name.split('.')
          const isNew = f.name === replaced
          const kind = ext === 'pdf' ? tasks.receipts.pdf : tasks.receipts.photo
          return (
            <li key={f.name} className="file-row" data-error={f.name === blurry || undefined}>
              <FilePreview name={f.name} kind="receipt" />
              <span className="have-text">
                <strong>{name}</strong>
                <span>{isNew ? `${kind}, ${upload.today}` : tasks.receipts.file(kind, formatDate(f.date))}</span>
                {f.name === blurry && <Problem>{tasks.unreadable.context}</Problem>}
              </span>
              {f.name !== blurry && <span className="file-ok" title={tasks.receipts.clear}><Icon name="complete" /><VisuallyHidden>{tasks.receipts.clear}</VisuallyHidden></span>}
              {isNew && !replacing && (
                <Inline>
                  <FilePreview button name={f.name} kind="receipt" />
                  <Button size="small" onClick={() => setReplacing(true)}>
                    {upload.replace}
                    <VisuallyHidden>: {name}</VisuallyHidden>
                  </Button>
                </Inline>
              )}
            </li>
          )
        })}
      </ul>
      {blurry || replacing ? (
        <Upload label={tasks.unreadable.upload} hint={tasks.unreadable.hint} check={upload.checking} onDone={send} />
      ) : (
        <ConfirmButton id="receipts" what="receipts" />
      )}
    </Stack>
  )
}

/** The bank closed the account payments went to and sent the new one: one question instead of typing a number. */
function BankBody() {
  const { derived, state, dispatch } = useApp()
  const acc = derived.scenario.generalData.account!
  const a = state.answers.bank
  const b = tasks.bank
  const [value, setValue] = useState(a.account ?? '')
  const [error, setError] = useState<string | undefined>()
  const save = () => {
    const digits = value.replace(/\D/g, '')
    if (digits.length !== 18) return setError(b.error)
    setError(undefined)
    dispatch({ type: 'set_bank_account', account: digits })
  }
  return (
    <Stack gap="section">
      <Compare long
        items={[
          { label: b.registered, value: <Account number={acc.number} /> },
          { label: b.fromBank, value: <Account number={acc.newNumber} /> },
        ]}
      />
      <Question
        legend={b.question(acc.newEnding)}
        value={a.answer}
        answer={a.answer === 'yes' ? b.answerYes : b.answerNo}
        onAnswer={(answer) => dispatch({ type: 'answer_bank', answer })}
      />
      {a.answer === 'no' && a.account === null && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          {/* Wide enough for the whole number, and the button right under it, never floating over it. */}
          <Stack gap="group">
            <Field label={b.label} hint={b.hint} example={b.example} error={error} inputMode="numeric" width="long" value={value} onChange={(e) => {
                setValue(formatAccountInput(e.target.value))
                setError(undefined)
              }} />
            <div>
              <Button type="submit" variant="primary">{b.save}</Button>
            </div>
          </Stack>
        </form>
      )}
    </Stack>
  )
}

/** A correction he sent about himself: the old value and his, and who checks it. */
function DetailsBody() {
  const { derived, state } = useApp()
  const g = derived.scenario.generalData
  const t = tasks.details
  const now = { holder: g.holder, place: g.place, active: t.activeYes }
  return (
    <Stack gap="section">
      {UNCHANGED.map((w) => ({ w, his: correctionOf(state.answers, 'details', w) }))
        .filter((x) => x.his !== null)
        .map(({ w, his }) => (
          <Compare
            long
            key={w}
            items={[
              { label: t.onRegister(t[w]), value: now[w] },
              { label: tasks.road.yours, value: his || t.wrong },
            ]}
          />
        ))}
      <Settled id="details" />
      <Note kind="assumption" />
    </Stack>
  )
}

/** The calvings the cow payment is worked out on: the registry's number and what it pays, confirmed in one tap. */
function CalvingsBody() {
  const { derived, dispatch } = useApp()
  const herd = derived.scenario.herd!
  const item = itemOf(derived, 'calvings')
  const rate = derived.scenario.measures.find((m) => m.id === 'cows_raising_calves')?.rateDinars ?? 0
  return (
    <Stack gap="section">
      <Compare items={[{ label: tasks.calvings.source, value: herd.cowsCalved }]} />
      <Text>{tasks.calvings.lead(herd.cowsCalved)}</Text>
      <Text variant="small">{tasks.measures.cows(herd.cowsCalved, formatDinars(rate), formatDinars(Math.round((herd.cowsCalved * rate) / 1000) * 1000))}</Text>
      <ConfirmButton id="calvings" what="calvings" />
      {item.status === 'awaiting_verification' ? (
        <Settled id="calvings" />
      ) : (
        item.status === 'action_required' && (
          <div>
            <Button size="small" onClick={() => dispatch({ type: 'ask_record_check', itemId: 'calvings' })}>{tasks.calvings.wrong}</Button>
          </div>
        )
      )}
    </Stack>
  )
}

// Each kind of decision gets its own body: a number, a map, a drawing, a choice of measures, a form.
export function TaskBody({ task }: { task: Task }) {
  const { state } = useApp()
  const asked = task.status === 'action_required' && task.id !== 'field_upper' ? helpState(state, task.id) : null
  // While Jelena has it, who acts next is all there is to say; then it is his question again.
  if (asked && asked !== 'resolved') return <Asked id={task.id} />
  return (
    <>
      {asked && <AskedOutcome id={task.id} />}
      <OwnBody task={task} />
    </>
  )
}

function OwnBody({ task }: { task: Task }) {
  const id = task.id
  if (isMapChange(id)) return <MapChangeCard id={id} />
  if (id.startsWith('added_')) return <AddedBody id={id} />
  switch (id) {
    case 'renewal':
      return <RenewalBody />
    case 'bank':
      return <BankBody />
    case 'herd':
      return <HerdBody />
    case 'pigs':
      return <PigsBody />
    case 'calvings':
      return <CalvingsBody />
    case 'field_bought':
      return <BoughtBody />
    case 'field_upper':
      return <InheritedBody />
    case 'measures':
      return <MeasuresBody />
    case 'receipts':
      return <ReceiptsBody />
    case 'details':
      return <DetailsBody />
    default:
      return null
  }
}

/** The one line a collapsed task shows: who has it, what's there, or how it ended. */
export function taskSummary(id: TaskId, d: Derived, state: AppCtx['state']): string {
  return (d.items.find((i) => i.id === id)?.status === 'action_required' && askedLine(id, state)) || recordLine(id, d, state)
}

/** The same without Jelena: what the record or his answer says. */
export function recordLine(id: TaskId, d: Derived, state: AppCtx['state']): string {
  const s = d.scenario
  const jelena = milanCaseState(state)
  if (id === 'renewal') return d.list.todo.some((t) => t.id === 'renewal') ? tasks.renewal.body : home.activeFarmer
  if (id === 'measures') return measureSummary(d, state.answers.measures.inputs)
  const added = state.answers.newFields.find((f) => `added_${f.id}` === id || (id === 'field_bought' && f.landId === 'bought'))
  if (added) return fieldLine(added)
  const item = itemOf(d, id)
  const done = item.status === 'complete'
  const g = s.generalData
  switch (id) {
    case 'bank':
      if (item.detail === 'bank_new') return tasks.bank.paidTo(g.account!.newEnding)
      if (item.detail === 'bank_own') return tasks.bank.paidTo((state.answers.bank.account ?? '').slice(-4))
      if (item.detail === 'bank_needs_account') return tasks.bank.label
      return tasks.bank.context(formatDate(g.account!.closedOn))
    case 'calvings': {
      const v = state.answers.requests.find((r) => r.kind === 'record_check' && r.itemId === 'calvings')?.value
      if (item.status !== 'awaiting_verification') return tasks.calvings.done(s.herd!.cowsCalved)
      return v ? tasks.calvings.askedWith(v, s.herd!.cowsCalved) : tasks.calvings.asked(s.herd!.cowsCalved)
    }
    case 'herd': {
      const h = s.herd!
      if (item.conflict) return tasks.herd.waiting(item.conflict.record)
      if (done) return tasks.herd.done(h.registryCount)
      return item.detail === 'herd_needs_count' ? tasks.herd.countLabel : tasks.herd.summary(h.registryCount, h.lastYearDeclared ?? 0)
    }
    case 'field_river': {
      const parts = riverParts(s, state.answers)
      if ((item.detail === 'river_split_done' || item.detail === 'river_past_land') && parts) {
        const [x, y] = parts.map((p) => tasks.river.part(en.crops[p.crop], formatHa(p.ha)))
        const both = tasks.river.split(x, y)
        return item.conflict ? `${both}. ${tasks.river.pastLand(formatHa(item.conflict.record))}` : both
      }
      if (item.detail === 'river_one_crop') return `${tasks.river.oneCrop}, ${tasks.river.mayCheck}`
      return mapContext(s, id)
    }
    case 'field_road': {
      const f = s.fields.find((x) => x.id === 'road')!
      const strip = item.paymentImpact?.areaHa ?? 0
      if (done && item.paymentImpact) return `${tasks.road.done(formatHa(roundHa(f.areaHa - strip)))}, ${tasks.road.payment(about(item.paymentImpact.amountDinars)).toLowerCase()}`
      if (item.status === 'awaiting_verification') return tasks.road.correctionAsked
      return mapContext(s, id)
    }
    case 'pigs':
      if (item.detail === 'pigs_household') return tasks.pigs.household
      if (item.detail === 'pigs_declared') return tasks.pigs.declared(s.pigs!.registryCount)
      return tasks.pigs.context(s.pigs!.registryCount)
    case 'field_bought':
      if (item.detail === 'bought_not_farmed') return tasks.bought.notFarmed
      if (item.detail === 'bought_needs_field') return tasks.work.bought_add
      return tasks.bought.context(formatHa(s.bought!.areaHa), formatDate(s.bought!.on))
    case 'field_upper':
      // Who acts next, in Jelena's words, the same on her desk and his phone.
      if (item.detail === 'inherit_settled') return tasks.inherit.outcome[milanOutcome(state) ?? 'kept']
      if (jelena) return tasks.inherit.state[jelena]
      if (item.detail === 'inherit_self') return tasks.inherit.self_
      return tasks.inherit.context(s.inherited!.owner)
    case 'details':
      return tasks.details.asked
    case 'receipts':
      if (item.detail === 'receipts_missing') return tasks.receipts.needed
      if (item.detail === 'receipts_unreadable') return tasks.unreadable.context
      return tasks.receipts.files(Math.max(1, s.documents.flatMap((x) => x.files).length))
    default:
      return ''
  }
}

