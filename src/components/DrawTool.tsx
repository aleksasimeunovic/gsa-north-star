import { useMemo, useRef, useState } from 'react'
import { drawField as t, formatHa } from '../copy/en'
import type { Point, Polygon } from '../data/scenarios'
import { blocking, closeProblem, cornerProblem, cutNeighbour, drawIssues, drawnHa, insertCorner, leaveOutOverlap, outlineProblem, snapCorner, type DrawContext, type DrawIssue, type DrawProblem } from '../logic/drawing'
import { outlineHa, sameLine } from '../logic/geometry'
import { Button } from '../ui/Button'
import { ChoiceButtons } from '../ui/ChoiceButtons'
import { VisuallyHidden } from '../ui/Layout'
import { StatusBadge } from '../ui/StatusBadge'
import { EditTools, MapStatus, RemoveHint } from '../ui/MapTools'

type Shape = { corners: Point[]; closed: boolean }
const ARROWS: Record<string, Point> = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } }

/** An open chain of corners is good when each corner could have been placed after the ones before it. */
const pathProblem = (corners: Point[], ctx: DrawContext): DrawProblem | null => {
  for (let i = 0; i < corners.length; i++) {
    const p = cornerProblem(corners.slice(0, i), corners[i], ctx)
    if (p) return p
  }
  return null
}

/**
 * A field he draws himself, kept locally until he saves it. While he draws, a cross on the map says where the
 * next corner goes (the middle of the map on a phone, the pointer with a mouse). It goes red where a corner
 * can't go, and the shape goes orange while it is too small or takes land he already declares. Once it has
 * three corners he can create it; then every corner, and the middle of every edge, pulls to where his field ends.
 */
export function useFieldDraw(ctx: DrawContext, start?: Polygon, jump?: { corners: Point[]; closed: boolean; cross?: Point }, keptBefore = false) {
  const first: Shape = start ? { corners: start, closed: true } : jump ? { corners: jump.corners, closed: jump.closed } : { corners: [], closed: false }
  const [shape, setShape] = useState<Shape>(first)
  const [past, setPast] = useState<Shape[]>([])
  const [future, setFuture] = useState<Shape[]>([])
  const [cross, setCrossState] = useState<{ point: Point; snapped: boolean; closes: boolean } | null>(() => (jump?.cross ? snapCorner(jump.cross, jump.corners, ctx, jump.closed) : null))
  // What he chose where it overlaps a neighbour's field, and the shape before a cut, so he can choose again.
  const [overlap, setOverlap] = useState<{ choice: 'cut' | 'kept'; before?: Point[] } | null>(keptBefore ? { choice: 'kept' } : null)
  // None of his drawing is on screen: the one thing offered then is the way back to it.
  const [lost, setLost] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const [stopped, setStopped] = useState<DrawProblem | null>(null)
  // He asked for a field that is still too small: only then is it said, not while he is on his way round.
  const [tried, setTried] = useState(false)
  const cur = useRef(shape)
  cur.current = shape
  const created = useRef(start ?? (jump?.closed ? jump.corners : null))
  // Started from the farmland's outline: its area is the record's, scaled as he moves the edge, like any record.
  const [basis, setBasis] = useState<{ polygon: Polygon; ha: number } | null>(null)
  const measure = (p: Polygon) => (p.length < 3 ? 0 : basis ? outlineHa(basis.polygon, basis.ha, p) : drawnHa(p))

  const { corners, closed } = shape
  const crossProblem = !closed && cross ? (cross.closes ? closeProblem(corners, ctx) : cornerProblem(corners, cross.point, ctx)) : null
  // The shape he would get with a corner at the cross: what the area chip and the colour measure.
  const preview = closed || !cross || cross.closes || crossProblem ? corners : [...corners, cross.point]
  const issues: DrawIssue[] = useMemo(() => drawIssues(preview, ctx), [preview, ctx])
  // The shape is orange while something is left to do; only the cross and its line go red, since only they can't be.
  // Still too small is where every drawing starts, so it is quiet until he closes the field or tries to.
  const shown = issues.filter((i) => i.kind !== 'too_small' || closed || tried)
  const mark: 'ok' | 'look' = shown.length ? 'look' : 'ok'
  // Whether what is on the map makes a field: nothing red under the cross, big enough, on no land he declares.
  const canClose = !closed && preview.length >= 3 && !crossProblem && !closeProblem(preview, ctx) && !blocking(issues).length
  /** What still stops the field: a neighbour's overlap never does. */
  const blocked = blocking(issues).length > 0

  const set = (next: Shape) => {
    setTried(false)
    cur.current = next
    setShape(next)
  }
  const remember = () => {
    setPast((p) => [...p, cur.current])
    setFuture([])
  }
  const tryCorners = (next: Point[]) => {
    const problem = cur.current.closed ? outlineProblem(next, ctx) : pathProblem(next, ctx)
    setStopped(problem)
    if (problem) return false
    set({ ...cur.current, corners: next })
    return true
  }
  const travel = (from: Shape[], to: Shape[], setFrom: (s: Shape[]) => void, setTo: (s: Shape[]) => void) => {
    if (!from.length) return
    setTo([...to, cur.current])
    setFrom(from.slice(0, -1))
    set(from[from.length - 1])
    setStopped(null)
    setSelected(null)
  }

  /** Where the next corner would go: snapped to what he can see, said on the map when it joins something. */
  const setCross = (p: Point | null) => {
    setCrossState(p ? snapCorner(p, cur.current.corners, ctx, cur.current.closed) : null)
    // Once he moves the map on, why the last move stopped is old news.
    setStopped(null)
  }

  const close = (c: Point[] = cur.current.corners) => {
    if (c.length < 3 || cur.current.closed) return false
    const problem = closeProblem(c, ctx)
    setStopped(problem)
    if (problem || blocking(drawIssues(c, ctx)).length) {
      setTried(true)
      return false
    }
    remember()
    created.current = c
    set({ corners: c, closed: true })
    setSelected(null)
    return true
  }

  return {
    corners,
    closed,
    cross,
    crossProblem,
    preview,
    issues: shown,
    mark,
    canClose,
    blocked,
    lost,
    setLost,
    /** The part a neighbour also declares, once the field is drawn, and what he chose about it. */
    sharedHa: closed ? (issues.find((i): i is Extract<DrawIssue, { kind: 'neighbour' }> => i.kind === 'neighbour')?.ha ?? 0) : 0,
    overlap,
    keep: () => setOverlap({ choice: 'kept' }),
    /** What would count after the cut, said before he chooses it. */
    cutHa: () => measure(cutNeighbour(cur.current.corners, ctx)),
    cut: () => {
      const before = cur.current.corners
      remember()
      if (tryCorners(cutNeighbour(before, ctx))) setOverlap({ choice: 'cut', before })
    },
    /** Back to the question, with the field as it was when he was asked. */
    askOverlap: () => {
      if (overlap?.before) {
        remember()
        set({ ...cur.current, corners: overlap.before })
      }
      setOverlap(null)
    },
    /** Starts from an outline GSA proposed (the farmland), closed, to change it. */
    load: (poly: Polygon, ha?: number) => {
      created.current = poly
      setBasis(ha ? { polygon: poly, ha } : null)
      set({ corners: poly, closed: true })
      setPast([])
      setFuture([])
      setSelected(null)
      setStopped(null)
    },
    areaHa: measure(preview),
    measure,
    selected,
    setSelected,
    stopped,
    setCross,
    remember,
    /** A corner at the cross, or at a point he clicked. On his first corner it closes the field. */
    add: (at?: Point) => {
      if (cur.current.closed) return
      const c = at ? snapCorner(at, cur.current.corners, ctx, false) : cross
      if (!c) return
      if (c.closes) return close()
      const problem = cornerProblem(cur.current.corners, c.point, ctx)
      setStopped(problem)
      if (problem) return false
      remember()
      set({ corners: [...cur.current.corners, c.point], closed: false })
      return true
    },
    close: () => close(),
    /** The button: the field exactly as the map shows it, so its size is the one written on both. */
    create: () => (crossProblem ? false : close(preview)),
    /** He pressed the middle of an edge: a corner there, which he then pulls. */
    insert: (edge: number, p: Point) => {
      remember()
      set({ ...cur.current, corners: insertCorner(cur.current.corners, edge, p) })
      setSelected(edge + 1)
      return edge + 1
    },
    move: (i: number, p: Point) => tryCorners(cur.current.corners.map((q, k) => (k === i ? snapCorner(p, [], ctx, true).point : q))),
    letGo: () => setPast((p) => (p.length && p[p.length - 1].closed === cur.current.closed && sameLine(p[p.length - 1].corners, cur.current.corners) ? p.slice(0, -1) : p)),
    nudge: (i: number, key: string, far: boolean) => {
      if (key === 'Delete' || key === 'Backspace') {
        drop(i)
        return true
      }
      const d = ARROWS[key]
      if (!d) return false
      remember()
      const p = cur.current.corners[i]
      const k = far ? 5 : 1
      tryCorners(cur.current.corners.map((q, n) => (n === i ? { x: p.x + d.x * k, y: p.y + d.y * k } : q)))
      return true
    },
    drop: (i: number) => drop(i),
    /** One tap that fixes an overlap: corners on land he declares move onto that field's edge. */
    leaveOut: () => {
      remember()
      tryCorners(leaveOutOverlap(cur.current.corners, ctx))
    },
    undo: () => travel(past, future, setPast, setFuture),
    redo: () => travel(future, past, setFuture, setPast),
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    /** Deleting the field he just drew: nothing left, nothing to undo. */
    clear: () => {
      set({ corners: [], closed: false })
      setPast([])
      setFuture([])
      setSelected(null)
      setStopped(null)
      created.current = null
    },
    /** Back to the field as he created it. */
    reset: () => {
      if (!created.current) return
      remember()
      set({ corners: created.current, closed: true })
      setSelected(null)
      setStopped(null)
    },
    isReset: !created.current || sameLine(created.current, corners),
  }

  function drop(i: number) {
    const c = cur.current
    if (c.closed && c.corners.length <= 3) return
    // While drawing, only a corner can go that leaves the rest a path he could have drawn.
    remember()
    if (tryCorners(c.corners.filter((_, k) => k !== i))) setSelected(null)
  }
}

export type FieldDraw = ReturnType<typeof useFieldDraw>

type DrawMessage = { text: string; title?: string; error?: boolean; fix?: boolean }

/** What the map says about the shape: red can't be, orange is still to do, with its fix when GSA has one. */
export function drawMessages(d: FieldDraw): DrawMessage[] {
  const out: DrawMessage[] = []
  if (d.crossProblem) out.push({ text: t.problem[d.crossProblem], error: true })
  else if (d.stopped) out.push({ text: t.stopped[d.stopped], error: true })
  const overlap = d.issues.find((i) => i.kind === 'overlaps')
  if (overlap?.kind === 'overlaps') out.push({ text: t.overlaps(overlap.field), fix: true })
  const shared = d.issues.find((i) => i.kind === 'neighbour')
  // Once the field is drawn, the panel asks what to do about it; while he draws, the map says it.
  if (shared?.kind === 'neighbour' && !d.closed && !out.length) out.push({ title: t.neighbour.title, text: t.neighbour.body(formatHa(shared.ha)) })
  if (out.length) return out
  if (d.issues.some((i) => i.kind === 'too_small')) out.push({ text: t.tooSmall })
  return out
}

/**
 * On the map while he draws: what's wrong or left to do, then Undo and Redo. A corner goes where he taps or clicks, and a tap on his first corner closes it.
 */
export function DrawIsland({ d }: { d: FieldDraw }) {
  const msgs = drawMessages(d)
  return (
    <>
      <div aria-live="polite">
        {/* One message at a time, what can't be first, so the map stays visible on a phone. */}
        {msgs.slice(0, 1).map((m) => (
          <MapStatus
            key={m.text}
            error={m.error}
            action={m.fix ? { label: t.leaveOut, onClick: d.leaveOut } : undefined}
          >
            {m.title && <strong>{m.title}. </strong>}
            {m.text}
          </MapStatus>
        ))}
        {!msgs.length && d.cross?.closes && !d.closed && <MapStatus icon="info">{t.onFirst}</MapStatus>}
        {!msgs.length && !d.cross?.closes && d.selected !== null && <RemoveHint />}
        <VisuallyHidden>{t.areaSaid(formatHa(d.areaHa), d.corners.length)}</VisuallyHidden>
      </div>
      <EditTools label={t.tools} canUndo={d.canUndo} canRedo={d.canRedo} onUndo={d.undo} onRedo={d.redo} reset={d.closed ? { hint: t.resetHint, disabled: d.isReset, onClick: d.reset } : undefined} />
    </>
  )
}

/**
 * Once there are three corners the field can be made, at the size the map shows. While the cross is on land that gets
 * no support it can't be, and the map says why; pressed while still too small, the map says that. Gone while his
 * drawing is off screen.
 */
export function CreateField({ d }: { d: FieldDraw }) {
  if (d.closed || d.corners.length < 3 || d.lost) return null
  return (
    <Button variant={d.canClose ? 'primary' : 'secondary'} aria-disabled={!d.canClose || undefined} onClick={d.create}>
      {d.crossProblem ? t.createWait : t.create(formatHa(d.areaHa))}
    </Button>
  )
}

/**
 * His field takes a piece a neighbour also declares: two ways on, each saying what counts after it. Never a block.
 * Once he has chosen, what that means, with the way to choose again.
 */
export function OverlapChoice({ d }: { d: FieldDraw }) {
  const n = t.neighbour
  if (d.overlap?.choice === 'cut' || (d.overlap && d.sharedHa > 0))
    return (
      <div className="overlap-result" role="status">
        <StatusBadge mark={d.overlap.choice === 'cut' ? 'done' : 'waiting'}>{d.overlap.choice === 'cut' ? n.cutDone : undefined}</StatusBadge>
        <p>{d.overlap.choice === 'cut' ? n.cutResult(formatHa(d.areaHa)) : n.keptResult}</p>
        <button type="button" className="text-action" onClick={d.askOverlap}>{n.change}</button>
      </div>
    )
  return (
    <ChoiceButtons
      quiet
      equal
      legend={n.ask}
      options={[
        { value: 'cut' as const, label: n.cut, note: n.cutResult(formatHa(d.cutHa())) },
        { value: 'keep' as const, label: n.keep, note: n.keepNote },
      ]}
      onChoose={(v) => (v === 'cut' ? d.cut() : d.keep())}
    />
  )
}
