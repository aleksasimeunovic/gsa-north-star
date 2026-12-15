import type { Action, AppState } from '../state/actions'
import { fresh, reducer } from '../state/store'
import type { PartCrop, ScenarioId } from '../data/scenarios'
import { derive } from './derive'

export function play(scenarioId: ScenarioId, ...actions: Action[]): AppState {
  let state: AppState = fresh(scenarioId)
  for (const action of actions) state = reducer(state, { action, at: '2026-04-28T10:00:00Z' })
  return state
}

export const run = (scenarioId: ScenarioId, ...actions: Action[]) => derive(play(scenarioId, ...actions))

/** Last year's two measures, chosen again. */
export const lastYear: Action = { type: 'choose_measures', chosen: ['plant_production', 'cows_raising_calves'] }

/** Split the river field, as Milan would. */
export const halfSplit = (crops: [PartCrop | null, PartCrop | null] = ['sunflower', 'wheat']): Action => ({
  type: 'set_split',
  split: { line: [{ x: 149, y: 22 }, { x: 278, y: 10 }], crops },
})

/** Every part answered the simple way and the rest confirmed: nothing left before submitting. */
export const readyButDedovina: Action[] = [
  { type: 'answer_bank', answer: 'yes' },
  { type: 'answer_herd', answer: 'yes' },
  { type: 'answer_pigs', answer: 'yes' },
  { type: 'answer_river', answer: 'yes' },
  halfSplit(),
  { type: 'answer_road', answer: 'yes' },
  { type: 'answer_bought', answer: 'no' },
  { type: 'choose_measures', chosen: ['plant_production', 'cows_raising_calves'] },
  { type: 'attach_document', documentId: 'unreadable_receipt' },
  { type: 'confirm', what: 'receipts' },
]

/** Dedovina settled: sent to Jelena, referred, and the land registry put it in his name. */
export const ready: Action[] = [
  ...readyButDedovina,
  { type: 'send_to_jelena', itemId: 'field_upper', note: '' },
  { type: 'advisor_act', caseId: 'milan_dedovina', act: 'referred' },
  { type: 'advisor_act', caseId: 'milan_dedovina', act: 'owner_decided', outcome: 'changed' },
]
