import { SCENARIOS, type Point } from '../data/scenarios'
import type { Action, AppState, Role, Split } from '../state/actions'
import { fresh, reducer } from '../state/store'
import { drawnHa } from './drawing'
import { gsaSplit } from './farm'

/**
 * Recording mode (prototype controls only): each moment is a clip in the case study deck. It starts the
 * scenario afresh, plays the answers that lead there, and names the screen to open. Pure, so it is tested.
 */
export type MomentId =
  | 'opening'
  | 'herd_no'
  | 'road_no'
  | 'incentives'
  | 'ready'
  | 'ready_warnings'
  | 'before_submit'
  | 'receipt'
  | 'amend'
  | 'review'
  | 'precision'
  | 'recovery'
  | 'mid_drag'
  | 'changes'
  | 'consequences'
  | 'animals'
  | 'service_milan'
  | 'service_jelena'
  | 'service_upload'
  | 'service_refer'
  | 'service_outcome'
  | 'readiness'
  | 'add_field'
  | 'draw_outside'
  | 'draw_live'
  | 'draw_finish'
  | 'draw_lost'
  | 'take_farmland'
  | 'overlap_neighbour'

/** The Prototype drawer's groups, in the order the story is told. */
export const MOMENT_GROUPS = [
  { id: 'asks', moments: ['opening', 'readiness', 'animals', 'changes'] },
  { id: 'no', moments: ['herd_no', 'road_no'] },
  { id: 'line', moments: ['review', 'precision', 'mid_drag', 'recovery', 'consequences'] },
  { id: 'draw', moments: ['add_field', 'take_farmland', 'draw_live', 'draw_outside', 'draw_finish', 'draw_lost', 'overlap_neighbour'] },
  { id: 'incentives', moments: ['incentives'] },
  { id: 'submit', moments: ['ready', 'ready_warnings', 'before_submit', 'receipt', 'amend'] },
  { id: 'handoff', moments: ['service_milan', 'service_jelena', 'service_upload', 'service_refer', 'service_outcome'] },
] as const satisfies { id: string; moments: MomentId[] }[]
export type MomentGroupId = (typeof MOMENT_GROUPS)[number]['id']
export const MOMENTS: MomentId[] = MOMENT_GROUPS.flatMap((g) => [...g.moments])

/** Where adding a field opens: its step, and a drawing under way with the cross where the next corner goes. */
export interface FieldStart {
  stage: 'place' | 'confirm' | 'draw' | 'details'
  landId?: string
  corners?: Point[]
  closed?: boolean
  cross?: Point
  /** The map moved away until none of the drawing is in view. */
  lost?: boolean
}

/** Where the river field's review opens: the editor, the editor after a move and an undo, held in the middle of a drag, or what the split changes. */
export type SplitStart = 'edit' | 'undone' | 'drag' | 'effects'

/** A line already worked on: what Undo and Redo walk through, and the bend under his finger, if one is. */
export interface SplitSeed {
  draft: Split
  past: Split[]
  future: Split[]
  held?: number
}

/** Where the Summary opens: at the last check, over the page. */
export type SubmitStart = 'before'

export interface Moment {
  submit?: SubmitStart
  state: AppState
  /** The screen to open, as the hash route. */
  route: string
  split?: SplitStart
  field?: FieldStart
}

const river = SCENARIOS.second_year.fields.find((f) => f.id === 'river')!
const AT = '2026-04-28T09:00:00Z'

/** Your details and Animals answered the usual way, so a Land clip starts where Milan would be. */
const detailsAndAnimals: Action[] = [
  { type: 'answer_bank', answer: 'yes' },
  { type: 'answer_herd', answer: 'yes' },
  { type: 'answer_pigs', answer: 'yes' },
]
/** The tree line field split along GSA's line: sunflowers by the trees, wheat on the rest. */
const riverSplit: Action[] = [
  { type: 'answer_river', answer: 'yes' },
  { type: 'set_split', split: gsaSplit(river, 'sunflower') },
]
/** GSA's line, then with a bend pulled towards the trees: the first move in both editor clips below. */
const gsaLine = gsaSplit(river)
const withBend = (from: Split, i: number, p: Point): Split => ({ ...from, line: from.line.map((q, k) => (k === i ? p : q)) })
const firstMove = withBend(gsaLine, 1, { x: 200, y: 29 })

export function splitSeed(start: SplitStart | null): SplitSeed | undefined {
  // A second pull took the line far into the wheat; Undo brought it back, so both Undo and Redo have something to do.
  if (start === 'undone') return { draft: firstMove, past: [gsaLine], future: [withBend(firstMove, 2, { x: 246, y: 82 })] }
  // The second bend, on its way along the edge the photo shows and joined to it.
  if (start === 'drag') return { draft: withBend(firstMove, 2, { x: 236, y: 39.98 }), past: [gsaLine, firstMove], future: [], held: 2 }
  return undefined
}
const landBefore: Action[] = [...detailsAndAnimals, ...riverSplit, { type: 'answer_road', answer: 'yes' }, { type: 'answer_bought', answer: 'no' }]
const sentDedovina: Action = { type: 'send_to_jelena', itemId: 'field_upper', note: 'My father died in 2019. I have the inheritance decision.' }
const jelena = (act: 'asked_farmer' | 'referred'): Action => ({ type: 'advisor_act', caseId: 'milan_dedovina', act })
const asked: Action[] = [...landBefore, sentDedovina, jelena('asked_farmer')]
const papersIn: Action[] = [...asked, { type: 'reply_to_jelena', note: 'Inheritance decision.jpg' }]

// A field on the free farmland, drawn corner by corner from its north-west corner (metres on the local grid).
const P = (x: number, y: number): Point => ({ x, y })
const corners = [P(290, 228), P(372, 240), P(396, 268), P(388, 283), P(313, 288), P(280, 282)]
// The same field taken a few metres onto the neighbour's plot on the east: 0.06 ha claimed twice.
const overNeighbour = [P(290, 228), P(372, 240), P(414, 243), P(411, 284), P(313, 288), P(280, 282)]
const drawing = (field: FieldStart) => ({ actions: landBefore, route: 'field/new', field })

/** Everything answered, with Dedovina on Jelena's desk: he can submit, and one thing waits on others. */
const allAnswered: Action[] = [
  ...landBefore,
  sentDedovina,
  { type: 'choose_measures', chosen: ['plant_production', 'cows_raising_calves'] },
  { type: 'attach_document', documentId: 'unreadable_receipt' },
  { type: 'confirm', what: 'receipts' },
]

/** Ready with two warnings: the road strip he disagrees with, and a field that overlaps his neighbour's. Dedovina is settled. */
const withWarnings: Action[] = [
  ...allAnswered,
  { type: 'answer_road', answer: 'no' },
  { type: 'save_field', field: { id: 'warned', landId: 'drawn', polygon: overNeighbour, areaHa: drawnHa(overNeighbour), name: 'Ledina', crop: 'wheat', neighbourHa: 0.06 } },
  jelena('referred'),
  { type: 'advisor_act', caseId: 'milan_dedovina', act: 'owner_decided', outcome: 'changed' },
]

const submitted: Action[] = [...allAnswered, { type: 'answer_road', answer: 'no' }, { type: 'sign_declarations', signed: true }, { type: 'submit' }]

const SPECS: Record<MomentId, { actions: Action[]; route: string; role?: Role; split?: SplitStart; field?: FieldStart; submit?: SubmitStart }> = {
  // What this year asks him about, before the first question.
  opening: { actions: [], route: 'welcome' },
  // 38 in the registry, 41 on his farm: both kept, and who settles it.
  herd_no: { actions: [{ type: 'answer_bank', answer: 'yes' }, { type: 'answer_herd', answer: 'no' }, { type: 'set_herd_count', count: 41 }], route: 'apply/task-herd' },
  // The road strip he says is still his field: both areas kept, and what counts until then.
  road_no: { actions: [...detailsAndAnimals, ...riverSplit, { type: 'answer_road', answer: 'no' }], route: 'review/field_road' },
  // Land done: last year's incentives first, then the ones GSA recommends with why.
  incentives: { actions: [...landBefore, sentDedovina], route: 'apply/step-measures' },
  ready: { actions: allAnswered, route: 'apply/step-submit' },
  // Nothing stops him, and two things take money off his payment while they are checked.
  ready_warnings: { actions: withWarnings, route: 'apply/step-submit' },
  // The same, signed, at the last check.
  before_submit: { actions: [...withWarnings, { type: 'sign_declarations', signed: true }], route: 'apply/step-submit', submit: 'before' },
  // Sent with Dedovina and the road strip still waiting on others, then opened again to change something.
  receipt: { actions: submitted, route: 'receipt' },
  amend: { actions: [...submitted, { type: 'amend' }], route: 'apply/step-submit' },
  // Velika njiva: "Is this where the crop changes?", GSA's line drawing itself in.
  review: { actions: [...detailsAndAnimals, { type: 'answer_river', answer: 'yes' }], route: 'review/field_river' },
  // The same line, in the editor: handles, snapping, the loupe and live areas.
  precision: { actions: [...detailsAndAnimals, { type: 'answer_river', answer: 'yes' }], route: 'review/field_river', split: 'edit' },
  // A bend held mid-drag, for a still: the magnifier, the join with the photo's edge, and the live areas.
  mid_drag: { actions: [...detailsAndAnimals, { type: 'answer_river', answer: 'yes' }], route: 'review/field_river', split: 'drag' },
  // A move he kept and a wrong one he took back: Redo is there because of it.
  recovery: { actions: [...detailsAndAnimals, { type: 'answer_river', answer: 'yes' }], route: 'review/field_river', split: 'undone' },
  // Duga njiva's road strip, then the parcel he bought, which comes next.
  changes: { actions: [...detailsAndAnimals, ...riverSplit], route: 'review/field_road' },
  // Crops chosen, at "What this changes", one tap from Confirm.
  consequences: { actions: [...detailsAndAnimals, { type: 'answer_river', answer: 'yes' }], route: 'review/field_river', split: 'effects' },
  animals: { actions: [{ type: 'answer_bank', answer: 'yes' }], route: 'apply/step-animals' },
  // Dedovina, still in his late father's name, with the rest of Land done.
  service_milan: { actions: landBefore, route: 'apply/task-field_upper' },
  service_jelena: { actions: [...landBefore, sentDedovina], route: 'queue/milan_dedovina', role: 'advisor' },
  // Jelena asked for his inheritance decision: he adds the photo on his phone.
  service_upload: { actions: asked, route: 'apply/task-field_upper' },
  // His papers are in: she refers it, then records the land registry's decision.
  service_refer: { actions: papersIn, route: 'queue/milan_dedovina', role: 'advisor' },
  // The land registry put Dedovina in his name: he sees it on his phone.
  service_outcome: {
    actions: [...papersIn, jelena('referred'), { type: 'advisor_act', caseId: 'milan_dedovina', act: 'owner_decided', outcome: 'changed' }],
    route: 'apply/task-field_upper',
  },
  // Nothing answered yet: the bar counts down from the start.
  readiness: { actions: [], route: 'apply' },
  // Add a field: where is it, his fields named around the free farmland.
  add_field: drawing({ stage: 'place' }),
  // Three corners down, the cross just south of the farmland: the red edge and why.
  draw_outside: drawing({ stage: 'draw', landId: 'drawn', corners: corners.slice(0, 3), cross: P(345, 300) }),
  // Two corners down, the cross where the third goes: side lengths and the live area.
  draw_live: drawing({ stage: 'draw', landId: 'drawn', corners: corners.slice(0, 2), cross: corners[2] }),
  // Five corners down, the cross back on the first: one tap closes the field, at the size the map and the button say.
  draw_finish: drawing({ stage: 'draw', landId: 'drawn', corners: corners.slice(0, 5), cross: corners[0] }),
  // A drawing under way, the map moved away from it: "Back to my drawing".
  draw_lost: drawing({ stage: 'draw', landId: 'drawn', corners: corners.slice(0, 4), lost: true }),
  // The farmland's outline taken whole: only its name and crop are left.
  take_farmland: drawing({ stage: 'details', landId: SCENARIOS.second_year.otherLand[0].id }),
  // Drawn over the neighbour's field: the orange warning with its two ways out.
  overlap_neighbour: drawing({ stage: 'draw', landId: 'drawn', corners: overNeighbour, closed: true }),
}

/** The state and screen for a clip, from a fresh start. */
export function moment(id: MomentId): Moment {
  const spec = SPECS[id]
  let state: AppState = { ...fresh('second_year'), role: 'farmer' }
  for (const action of spec.actions) state = reducer(state, { action, at: AT })
  // Recording starts clean: no Undo from the answers that led here.
  state = { ...state, role: spec.role ?? 'farmer', past: [] }
  return { state, route: spec.route, ...(spec.split ? { split: spec.split } : {}), ...(spec.field ? { field: spec.field } : {}), ...(spec.submit ? { submit: spec.submit } : {}) }
}
