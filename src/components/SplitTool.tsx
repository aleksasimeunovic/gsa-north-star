import { useEffect, useState } from 'react'
import { en, formatDinars, formatHa, split as copy, steps, tasks, settled } from '../copy/en'
import { PART_CROPS, type Field, type PartCrop, type Point, type Polygon } from '../data/scenarios'
import { fieldWith, gsaSplit, splitEffects } from '../logic/farm'
import {
  fitLine,
  followsEdge,
  keepInside,
  outlinePath,
  partNames,
  pullLine,
  pullOutline,
  removeBend,
  removeCorner,
  roundHa,
  sameLine,
  pastLand,
  shapeProblem,
  SNAP_M,
  snapToAny,
  splitField,
  tidyLine,
  tidyOutline,
  toFieldEdge,
  type ShapeProblem,
  type SplitLine,
} from '../logic/geometry'
import type { Split } from '../state/actions'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { ChoiceButtons } from '../ui/ChoiceButtons'
import { countsText, SettledCard } from './Settled'
import { meanwhile } from '../logic/waiting'
import { Compare, Inline, Stack, Text, VisuallyHidden } from '../ui/Layout'
import { PanelHead, StageAction } from '../ui/MapStage'
import { EditTools, MapStatus, RemoveHint, SnapStatus } from '../ui/MapTools'
import { Note } from '../ui/Note'
import { Select } from '../ui/Select'
import { Disclosure } from '../ui/Disclosure'
import { useApp } from './AppContext'
import { Evidence } from './Evidence'

const STEP_M = 5
const ARROWS: Record<string, Point> = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } }
export const edgeOf = (field: Field) => (field.signal?.kind === 'satellite_difference' ? field.signal.edge : field.polygon)

/** Why a move stopped where it did, said at that moment. */
type Stopped = 'edge' | ShapeProblem | null
/** The point he is working on: a bend in the line, or a corner of his field. */
export type Selected = { on: 'line' | 'field'; i: number } | null

const proposal = (field: Field): Split => gsaSplit(field)

const samePoly = (a: Polygon, b: Polygon) => sameLine(a, b)

/**
 * Draft split, kept locally until he confirms. Undo and redo walk through drafts, and nothing here counts
 * as declared. Whatever he does, the draft is always a field and a line the field can be split by.
 * `record` is the field as registered; the draft may move its edge.
 */
/**
 * The line he was pulling when he left the map (Back, the stepper, a look at another field): kept until he
 * confirms the split or answers the question again, so leaving never costs him his work.
 */
let kept: { key: string; draft: Split } | null = null
const keptKey = (record: Field, stored: Split | null) => `${record.id}:${JSON.stringify(stored)}`
export const forgetSplitDraft = () => {
  kept = null
}
/** Prototype recording: start the river field from a prepared draft, as if he had left it there. */
export const seedSplitDraft = (record: Field, stored: Split | null, draft: Split) => {
  kept = { key: keptKey(record, stored), draft }
}

export function useSplitDraft(record: Field, stored: Split | null) {
  const key = keptKey(record, stored)
  const [draft, setDraft] = useState<Split>(() => (kept?.key === key ? kept.draft : (stored ?? proposal(record))))
  useEffect(() => {
    kept = { key, draft }
  }, [key, draft])
  const [past, setPast] = useState<Split[]>([])
  const [future, setFuture] = useState<Split[]>([])
  const [stopped, setStopped] = useState<Stopped>(null)
  const [selected, setSelected] = useState<Selected>(null)
  // Confirm first: he edits only once he says GSA's line is wrong.
  const [editing, setEditing] = useState(false)
  // The line first; his field's own edge moves only once he asks for it.
  const [edge, setEdge] = useState(!!draft.boundary)
  // Snap works on its own; the map says when it joined an edge, with a way to turn it off.
  const [snap, setSnap] = useState(true)
  const [snapped, setSnapped] = useState(false)
  // The part the panel is talking about right now, lit on the map too.
  const [lit, setLit] = useState<0 | 1 | null>(null)
  // Parts the panel says something is wrong with (no crop yet), red on the map too.
  const [faulty, setFaulty] = useState<number[]>([])
  const field = fieldWith(record, draft.boundary)
  const result = splitField(field.polygon, draft.line, field.areaHa)

  const remember = () => {
    setPast((p) => [...p, draft])
    setFuture([])
  }
  const update = (next: Split, rec = true, why: Stopped = null) => {
    if (rec) remember()
    // A field moved back onto its registered edge is the record again.
    const boundary = next.boundary && !samePoly(next.boundary, record.polygon) ? next.boundary : undefined
    setDraft({ ...next, boundary })
    setStopped(why)
  }
  /** A press that moved nothing leaves nothing to undo. */
  const settle = (next: Split) => {
    const last = past[past.length - 1]
    if (last && sameLine(last.line, next.line) && samePoly(last.boundary ?? record.polygon, next.boundary ?? record.polygon)) setPast(past.slice(0, -1))
  }
  const travel = (from: Split[], to: Split[], setFrom: (s: Split[]) => void, setTo: (s: Split[]) => void) => {
    if (!from.length) return
    const next = from[from.length - 1]
    setTo([...to, draft])
    setFrom(from.slice(0, -1))
    setDraft(next)
    setStopped(null)
    setSelected(null)
  }
  const undo = () => travel(past, future, setPast, setFuture)
  const redo = () => travel(future, past, setFuture, setPast)
  return { record, field, draft, result, update, remember, settle, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0, stopped, setStopped, selected, setSelected, editing, setEditing, edge, setEdge, snap, setSnap, snapped, setSnapped, lit, setLit, faulty, setFaulty, pastLand: pastLand(record.land, field.polygon) }
}

export type SplitDraft = ReturnType<typeof useSplitDraft>

/**
 * Moving the line and the field's edge, whatever moves them. He never places a point on empty ground: he
 * pulls the line or the edge, which bends where he pulled, and moves the corners and bends that makes. A move
 * that would leave a bad shape stops at the last good one before it, and the map says why, so there is no
 * invalid shape to come back from. Going past the farmland registered around it is allowed and flagged: the
 * record can be wrong, so the land registry checks it.
 */
export function splitMoves(d: SplitDraft) {
  const { draft, record } = d
  const poly = d.field.polygon
  const edge = edgeOf(record)
  const haOf = (b: Polygon) => fieldWith(record, b).areaHa
  // What he can see and follow: the edge the photo shows, and his field's edge as registered.
  let joined = false
  const snapped = (p: Point) => {
    if (!d.snap) return p
    const r = snapToAny(p, [edge, outlinePath(record.polygon)])
    joined = r.snapped
    return r.point
  }

  type Shape = { boundary: Polygon; line: SplitLine; clamped?: boolean }
  const commit = (at: (t: number) => Shape, rec: boolean) => {
    const full = at(1)
    d.setSnapped(joined)
    const problem = shapeProblem(full.boundary, full.line, haOf(full.boundary))
    if (!problem) return d.update({ ...draft, boundary: full.boundary, line: full.line }, rec, full.clamped ? 'edge' : null)
    let lo = 0
    let hi = 1
    for (let k = 0; k < 12; k++) {
      const mid = (lo + hi) / 2
      const m = at(mid)
      if (shapeProblem(m.boundary, m.line, haOf(m.boundary))) hi = mid
      else lo = mid
    }
    const good = at(lo)
    d.update({ ...draft, boundary: good.boundary, line: good.line }, rec, problem)
  }
  const isEnd = (i: number) => i === 0 || i === draft.line.length - 1
  /** With Snap on, an end close to where the photo's edge meets the field joins it. */
  const snapEnd = (p: Point) => {
    const e = [edge[0], edge[edge.length - 1]].find((q) => d.snap && Math.hypot(q.x - p.x, q.y - p.y) <= SNAP_M)
    if (e) joined = true
    return e ?? p
  }
  const lerp = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

  const moveBend = (i: number, p: Point, rec: boolean) => {
    const from = draft.line[i]
    commit((t) => {
      const at = lerp(from, p, t)
      const line = draft.line.map((q, k) => (k === i ? q : q))
      if (isEnd(i)) {
        line[i] = snapEnd(toFieldEdge(poly, at))
        return { boundary: poly, line }
      }
      const inside = keepInside(poly, snapped(at))
      line[i] = inside.point
      return { boundary: poly, line, clamped: inside.clamped }
    }, rec)
  }
  const moveCorner = (i: number, p: Point, rec: boolean) => {
    const from = poly[i]
    commit((t) => {
      const boundary = poly.map((q, k) => (k === i ? snapped(lerp(from, p, t)) : q))
      return { boundary, line: fitLine(boundary, draft.line) }
    }, rec)
  }
  const movePoint = (sel: NonNullable<Selected>, p: Point, rec: boolean) => (sel.on === 'line' ? moveBend(sel.i, p, rec) : moveCorner(sel.i, p, rec))

  /** A press on the line: the bend he pressed near, or a new one there. */
  const pull = (p: Point): Selected => {
    const r = pullLine(draft.line, p)
    d.remember()
    d.update({ ...draft, line: r.line }, false)
    const sel = { on: 'line' as const, i: r.bend }
    d.setSelected(sel)
    return sel
  }
  /** A press on the field's edge: the corner he pressed near, or a new one there. */
  const pullEdge = (p: Point): Selected => {
    const r = pullOutline(poly, p)
    d.remember()
    d.update({ ...draft, boundary: r.poly }, false)
    const sel = { on: 'field' as const, i: r.corner }
    d.setSelected(sel)
    return sel
  }
  /** `moved` false: a click that placed a point, which stays where he put it until he moves or takes it out. */
  const letGo = (moved = true) => {
    if (!moved) return
    // Only a point he dragged onto a straight stretch goes: the corners traced from the photo stay.
    const sel = d.selected
    const line = tidyLine(draft.line)
    const boundary = sel?.on === 'field' ? tidyOutline(poly, sel.i) : poly
    const next = { ...draft, line: fitLine(boundary, line), boundary }
    if (line.length !== draft.line.length || boundary.length !== poly.length) {
      d.update(next, false, d.stopped)
      d.setSelected(null)
    }
    d.settle(next)
  }
  const drop = (sel: NonNullable<Selected>) => {
    if (sel.on === 'line') {
      if (isEnd(sel.i)) return
      d.update({ ...draft, line: removeBend(draft.line, sel.i) })
    } else {
      const boundary = removeCorner(poly, sel.i)
      const line = fitLine(boundary, draft.line)
      const problem = shapeProblem(boundary, line, haOf(boundary))
      if (problem) return d.setStopped(problem)
      d.update({ ...draft, boundary, line })
    }
    d.setSelected(null)
  }
  /** Arrow keys: 5 m a press, 1 m with Shift. Delete takes the point out. */
  const nudge = (sel: NonNullable<Selected>, key: string, fine: boolean) => {
    if (key === 'Delete' || key === 'Backspace') {
      drop(sel)
      return true
    }
    const a = ARROWS[key]
    if (!a) return false
    const step = fine ? 1 : STEP_M
    const from = sel.on === 'line' ? draft.line[sel.i] : poly[sel.i]
    movePoint(sel, { x: from.x + a.x * step, y: from.y + a.y * step }, true)
    return true
  }
  const reset = () => {
    d.update({ ...draft, boundary: undefined, line: edge })
    d.setSelected(null)
    d.setSnapped(false)
  }
  const isReset = sameLine(draft.line, edge) && !draft.boundary
  return { movePoint, pull, pullEdge, letGo, drop, nudge, reset, isReset, isEnd }
}

const namesOf = (d: SplitDraft) => (d.result ? partNames(d.result.parts) : null)
/** The parts as they sit on the map: top before bottom, left before right. */
const orderOf = (d: SplitDraft): (0 | 1)[] => {
  const n = namesOf(d)
  return n && (n[0] === 'bottom' || n[0] === 'right') ? [1, 0] : [0, 1]
}
const partLabel = (d: SplitDraft, i: 0 | 1) => {
  const n = namesOf(d)
  return n ? copy.part[n[i]] : ''
}

/** What's written on each part of the map at each step: which part and its size, then what grows there. */
export function partLabels(d: SplitDraft, step: 'line' | 'crops' | 'effects'): [string, string] {
  const r = d.result
  if (!r) return ['', '']
  const label = (i: 0 | 1) => {
    const ha = formatHa(r.areasHa[i])
    const crop = d.draft.crops[i]
    return step === 'line' || !crop ? copy.partArea(partLabel(d, i), ha) : copy.areaCrop(copy.partArea(partLabel(d, i), ha), en.crops[crop])
  }
  return [label(0), label(1)]
}

/**
 * Step 1's toolbar, once he edits: direct manipulation does the work, so the island holds Undo, Snap and Reset
 * (Redo once he has undone something). The map says when a point joined an edge, with the way to stop it there. Why a move stopped is said in the same place, and so is an edge past the
 * registered farmland, which is flagged for a check rather than stopped.
 */
export function LineTools({ d }: { d: SplitDraft }) {
  const moves = splitMoves(d)
  const t = copy.tools
  const order = orderOf(d)
  const r = d.result
  const areas = r ? order.map((i) => copy.partArea(partLabel(d, i), formatHa(r.areasHa[i]))).join(', ') : ''
  // A short tick under the finger when a point joins an edge, where the phone can.
  useEffect(() => {
    if (d.snapped && d.snap) navigator.vibrate?.(8)
  }, [d.snapped, d.snap])
  const setSnap = (on: boolean) => {
    d.setSnap(on)
    d.setSnapped(false)
  }
  const status = d.stopped ? (
    <MapStatus>
      {copy.stopped[d.stopped]}
      {d.stopped === 'too_small' && <Note kind="design" />}
    </MapStatus>
  ) : d.snap && d.snapped ? (
    <SnapStatus on joined onChange={setSnap}>
      <Note kind="design" />
    </SnapStatus>
  ) : d.pastLand ? (
    <MapStatus>
      {copy.pastLand} <Note kind="design" />
    </MapStatus>
  ) : d.selected ? (
    <RemoveHint />
  ) : null

  return (
    <>
      <div aria-live="polite">
        {status}
        <VisuallyHidden>{areas}</VisuallyHidden>
      </div>
      <EditTools label={t.label} canUndo={d.canUndo} canRedo={d.canRedo} onUndo={d.undo} onRedo={d.redo} snap={{ on: d.snap, onChange: setSnap }} reset={{ hint: t.resetHint, idle: t.resetIdle, disabled: moves.isReset, onClick: moves.reset }} />
    </>
  )
}

/** Still exactly the line GSA drew from the photo: a suggestion until he confirms it or moves it. */
export const isGsaLine = (d: SplitDraft) => followsEdge(d.draft.line, edgeOf(d.record)) && !d.draft.boundary

/**
 * Step 1, confirmation first: GSA's line is a suggestion from the photo, and the usual answer is that it's right,
 * so he confirms it without touching the map. Only if it's wrong does he edit it, or reject it and start from a
 * straight line. The tools are on the map.
 */
export function LineStep({ d, title, onNext }: { d: SplitDraft; title: string; onNext: () => void }) {
  const onEdge = isGsaLine(d)

  // On a keyboard, undo and redo work as everywhere else.
  useEffect(() => {
    if (!d.editing) return
    const key = (e: KeyboardEvent) => {
      // Escape lets go of the point he selected, as in any editor.
      if (e.key === 'Escape' && d.selected) {
        d.setSelected(null)
        ;(document.activeElement as HTMLElement | null)?.blur?.()
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) d.redo()
        else d.undo()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const claimed = d.field.claimedHa
  const moved = d.draft.boundary ? roundHa((claimed ?? d.field.areaHa) - d.record.areaHa) : 0
  const r = d.result
  const order = orderOf(d)
  const areas = r ? order.map((i) => copy.partArea(partLabel(d, i), formatHa(r.areasHa[i]))).join(' and ') : ''

  if (!d.editing)
    return (
      <>
        <PanelHead id="split-title" title={copy.check.question}>
          {/* Said on a phone too: the line is a suggestion, not a fact. */}
          <Text variant="secondary">
            {onEdge ? copy.check.suggested : copy.check.yours} <Note kind="ai" />
          </Text>
          {/* The two parts in words too, so the sizes read without finding them on the map. */}
          {r && <Text variant="secondary">{areas}</Text>}
          <Evidence id="field_river" />
        </PanelHead>
        <StageAction inPanel>
          <ChoiceButtons
            legend={copy.check.question}
            quiet
            options={[
              { value: 'yes' as const, label: copy.check.yes },
              { value: 'no' as const, label: copy.check.no, icon: 'edit' as const },
            ]}
            onChoose={(v) => (v === 'yes' ? onNext() : d.setEditing(true))}
          />
        </StageAction>
      </>
    )

  return (
    <>
      <PanelHead id="split-title" title={title}>
        <div className="split-lead">
          <Text variant="secondary">{d.edge ? copy.yourEdge : copy.yourLine}</Text>
        </div>
        {/* Only on a touch screen, where one finger now moves the line and never the map. */}
        <p className="touch-hint hint">{copy.twoFingers}</p>
        <Evidence id="field_river" />
      </PanelHead>
      {r && <Text>{areas}</Text>}
      {!d.edge && (
        <div>
          <Button onClick={() => d.setEdge(true)}>
            <Icon name="edit" size="sm" />
            {copy.changeEdge}
          </Button>
        </div>
      )}
      {moved !== 0 && !d.pastLand && <Text variant="secondary">{copy.fieldNow(formatHa(claimed ?? d.field.areaHa), formatHa(Math.abs(moved)), moved > 0)}</Text>}
      {/* Past the registered farmland is a disagreement with a record, not a drawing mistake: it gets an owner and a check, straight away. */}
      {d.pastLand && claimed !== undefined && <PastLandDispute counted={d.field.areaHa} claimed={claimed} />}
      <StageAction>
        <Inline>
          <Button variant="primary" disabled={!d.result} onClick={onNext}>{copy.next}</Button>
        </Inline>
      </StageAction>
    </>
  )
}

/** Step 2: what grows in each part, in the order they sit on the map. A tap on a part comes here. */
export function CropsStep({ d, title, onNext }: { d: SplitDraft; title: string; onNext: () => void }) {
  const { draft, result } = d
  const same = !!draft.crops[0] && draft.crops[0] === draft.crops[1]
  const complete = !!result && !!draft.crops[0] && !!draft.crops[1] && !same
  const order = orderOf(d)
  const options = PART_CROPS.map((c) => ({ value: c, label: en.crops[c] }))
  // Continue is never grey: pressed too early, it says which part still needs a crop and goes there.
  const [tried, setTried] = useState(false)
  const errorAt = (i: number) => (same && i === order[1] ? copy.sameError : tried && !draft.crops[i] ? copy.cropMissing : undefined)
  const faultyKey = order.filter((i) => errorAt(i)).join()
  useEffect(() => {
    d.setFaulty(faultyKey ? faultyKey.split(',').map(Number) : [])
    return () => d.setFaulty([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faultyKey])
  const next = () => {
    if (complete) return onNext()
    setTried(true)
    const missing = order.find((i) => !draft.crops[i]) ?? order[1]
    document.getElementById(`part-crop-${missing}`)?.focus()
  }
  return (
    <>
      <PanelHead id="split-title" title={title}>
        <Text variant="secondary">{copy.cropsHint}</Text>
      </PanelHead>
      <Stack gap="md">
      {result &&
        order.map((i) => (
          <div key={i} onMouseEnter={() => d.setLit(i)} onMouseLeave={() => d.setLit(null)} onFocus={() => d.setLit(i)} onBlur={() => d.setLit(null)}>
          <Select
            id={`part-crop-${i}`}
            label={copy.cropFor(partLabel(d, i), formatHa(result.areasHa[i]))}
            placeholder={copy.choose}
            options={options}
            value={draft.crops[i] ?? ''}
            error={errorAt(i)}
            onChange={(e) => {
              const crops: Split['crops'] = [...draft.crops]
              crops[i] = (e.target.value || null) as PartCrop | null
              d.update({ ...draft, crops }, false)
            }}
          />
          </div>
        ))}
      </Stack>
      <StageAction>
        <Inline>
          <Button variant="primary" onClick={next}>{copy.next}</Button>
        </Inline>
      </StageAction>
    </>
  )
}

/**
 * Step 3: before he confirms, what the split does to the rest of his application, worked out from the same
 * rules as the estimate, in three groups so cause and effect can't be missed: what changes, what stays the
 * same (folded away), and what still needs his decision, which comes first. GSA never applies for a measure because a crop or an edge changed.
 */
export function EffectsStep({ d, title, onConfirm }: { d: SplitDraft; title: string; onConfirm: (s: Split) => void }) {
  const { derived, state } = useApp()
  const e = splitEffects(derived.base, state.answers, d.draft)
  if (!e) return null
  const c = copy.effects
  const about = (n: number) => formatDinars(Math.round(Math.abs(n) / 100) * 100)
  const parts = e.parts.map((p) => copy.areaCrop(formatHa(p.ha), en.crops[p.crop])).join(' and ')
  const money = e.movedDinars - e.lostDinars
  // Each line says what it was and what it becomes, so cause and effect read in one glance.
  type Row = { label: string; before?: string; after: string }
  const changes: Row[] = [{ label: c.field, before: copy.areaCrop(formatHa(d.record.areaHa), en.crops[d.record.cropLastYear]), after: parts }]
  const same: Row[] = []
  const decide: Row[] = []
  if (e.pastLand) changes.push({ label: c.edge, after: c.pastLand(formatHa(e.pastLand.claimedHa), formatHa(e.pastLand.countedHa)) })
  else if (e.movedHa) changes.push({ label: c.total, before: formatHa(d.record.areaHa), after: c.totalMoved(formatHa(e.totalHa), formatHa(Math.abs(e.movedHa)), e.movedHa > 0) })
  else same.push({ label: c.total, after: formatHa(e.totalHa) })
  if (money) changes.push({ label: c.estimate, after: money > 0 ? c.more(about(money)) : e.lostHa ? c.less(about(money)) : c.smaller(about(money)) })
  else same.push({ label: c.estimate, after: c.sameMoney })
  if (e.lostHa) changes.push({ label: c.plant, after: c.oneCounts(formatHa(roundHa(e.totalHa - e.lostHa))) })
  else same.push({ label: c.plant, after: c.bothCount })
  // What is left in Land: this task closes once he confirms.
  const left = derived.list.steps.find((st) => st.id === 'land')?.left ?? 0
  if (left > 0) changes.push({ label: c.left, before: steps.left('land', left), after: steps.left('land', left - 1) })
  if (e.newCrop) decide.push({ label: en.measures.certified_seed, before: c.notRecommended, after: c.newCrop(en.crops[e.newCrop.crop].toLowerCase()) })
  if (e.coverChosen) decide.push({ label: en.measures.green_cover, after: c.cover })
  const rowsOf = (rows: Row[]) => (
    <dl className="effects-rows">
      {rows.map((r) => (
        <div key={r.label}>
          <dt>{r.label}</dt>
          <dd>
            {r.before && (
              <>
                <span className="effects-before">{r.before}</span>
                <Icon name="forward" size="sm" />
                <VisuallyHidden>{c.becomes}</VisuallyHidden>
              </>
            )}
            <span>{r.after}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
  const group = (title: string, rows: Row[]) =>
    rows.length > 0 && (
      <section className="effects-group">
        <h3>{title}</h3>
        {rowsOf(rows)}
      </section>
    )
  // What needs his decision first, then what changes; what stays the same is there on request.
  return (
    <>
      <PanelHead id="split-title" title={title} />
      {decide.length ? group(c.decide, decide) : <Text variant="secondary">{c.nothingToDecide}</Text>}
      {group(c.changes, changes)}
      {same.length > 0 && <Disclosure label={c.stays}>{rowsOf(same)}</Disclosure>}
      {(e.lostHa > 0 || e.newCrop || e.pastLand) && <Note kind="assumption" />}
      <StageAction>
        <Inline>
          <Button variant="primary" onClick={() => onConfirm(d.draft)}>{copy.confirm}</Button>
        </Inline>
      </StageAction>
    </>
  )
}

/** His edge goes past the registered farmland: both areas kept, who settles it and what happens next. */
export function PastLandDispute({ counted, claimed }: { counted: number; claimed: number }) {
  const { derived } = useApp()
  return (
    <div aria-live="polite">
      <Stack gap="group">
        <Compare
          items={[
            { label: tasks.road.landMap, value: formatHa(counted) },
            { label: tasks.road.yours, value: formatHa(claimed) },
          ]}
        />
        <SettledCard who="land_registry" what={settled.what.field_river} counts={countsText(meanwhile(derived.scenario, { id: 'field_river', status: 'awaiting_verification', detail: 'river_past_land', conflict: { record: counted, his: claimed, owner: 'land_map' } }))} />
        <Note kind="assumption" />
      </Stack>
    </div>
  )
}
