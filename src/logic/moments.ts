import { SCENARIOS } from '../data/scenarios'
import type { Action, AppState, Role } from '../state/actions'
import { fresh, reducer } from '../state/store'
import { gsaSplit } from './farm'

/**
 * Recording mode (prototype controls only): each moment is a clip in the case study deck. It starts the
 * scenario afresh, plays the answers that lead there, and names the screen to open. Pure, so it is tested.
 */
export type MomentId =
  | 'review'
  | 'precision'
  | 'recovery'
  | 'changes'
  | 'consequences'
  | 'animals'
  | 'service_milan'
  | 'service_jelena'
  | 'service_upload'
  | 'service_refer'
  | 'service_outcome'
  | 'readiness'

export const MOMENTS: MomentId[] = ['review', 'precision', 'recovery', 'changes', 'consequences', 'animals', 'service_milan', 'service_jelena', 'service_upload', 'service_refer', 'service_outcome', 'readiness']

/** Where the river field's review opens: GSA's line to confirm, the editor, or what the split changes. */
export type SplitStart = 'edit' | 'effects'

export interface Moment {
  state: AppState
  /** The screen to open, as the hash route. */
  route: string
  split?: SplitStart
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
const landBefore: Action[] = [...detailsAndAnimals, ...riverSplit, { type: 'answer_road', answer: 'yes' }, { type: 'answer_bought', answer: 'no' }]
const sentDedovina: Action = { type: 'send_to_jelena', itemId: 'field_upper', note: 'My father died in 2019. I have the inheritance decision.' }
const jelena = (act: 'asked_farmer' | 'referred'): Action => ({ type: 'advisor_act', caseId: 'milan_dedovina', act })
const asked: Action[] = [...landBefore, sentDedovina, jelena('asked_farmer')]
const papersIn: Action[] = [...asked, { type: 'reply_to_jelena', note: 'Inheritance decision.jpg' }]

const SPECS: Record<MomentId, { actions: Action[]; route: string; role?: Role; split?: SplitStart }> = {
  // Velika njiva: "Is this where the crop changes?", GSA's line drawing itself in.
  review: { actions: [...detailsAndAnimals, { type: 'answer_river', answer: 'yes' }], route: 'review/field_river' },
  // The same line, in the editor: handles, snapping, the loupe and live areas.
  precision: { actions: [...detailsAndAnimals, { type: 'answer_river', answer: 'yes' }], route: 'review/field_river', split: 'edit' },
  recovery: { actions: [...detailsAndAnimals, { type: 'answer_river', answer: 'yes' }], route: 'review/field_river', split: 'edit' },
  // Duga njiva's road strip, then the parcel he bought, which comes next.
  changes: { actions: [...detailsAndAnimals, ...riverSplit], route: 'review/field_road' },
  // Crops chosen, at "What this changes", one tap from Confirm.
  consequences: { actions: [...detailsAndAnimals, { type: 'answer_river', answer: 'yes' }], route: 'review/field_river', split: 'effects' },
  animals: { actions: [{ type: 'answer_bank', answer: 'yes' }], route: 'welcome/step-animals' },
  // Dedovina, still in his late father's name, with the rest of Land done.
  service_milan: { actions: landBefore, route: 'welcome/task-field_upper' },
  service_jelena: { actions: [...landBefore, sentDedovina], route: 'queue', role: 'advisor' },
  // Jelena asked for his inheritance decision: he adds the photo on his phone.
  service_upload: { actions: asked, route: 'welcome/task-field_upper' },
  // His papers are in: she refers it, then records the land registry's decision.
  service_refer: { actions: papersIn, route: 'queue', role: 'advisor' },
  // The land registry put Dedovina in his name: he sees it on his phone.
  service_outcome: {
    actions: [...papersIn, jelena('referred'), { type: 'advisor_act', caseId: 'milan_dedovina', act: 'owner_decided', outcome: 'changed' }],
    route: 'welcome/task-field_upper',
  },
  // Nothing answered yet: the bar counts down from the start.
  readiness: { actions: [], route: 'welcome' },
}

/** The state and screen for a clip, from a fresh start. */
export function moment(id: MomentId): Moment {
  const spec = SPECS[id]
  let state: AppState = { ...fresh('second_year'), role: 'farmer' }
  for (const action of spec.actions) state = reducer(state, { action, at: AT })
  // Recording starts clean: no Undo from the answers that led here.
  state = { ...state, role: spec.role ?? 'farmer', past: [] }
  return { state, route: spec.route, ...(spec.split ? { split: spec.split } : {}) }
}
