import type { Crop, MeasureId, PartCrop, Point, Polygon, ScenarioId } from '../data/scenarios'

export type YesNo = 'yes' | 'no'
export type Role = 'farmer' | 'advisor'
export type Actor = 'Milan' | 'Jelena' | 'GSA'

/** Things GSA already has, confirmed by name. */
export type Confirmable = 'receipts' | 'calvings'

/** A measure input: text or a number as text, a choice, a list of fields, a ticked promise, or a file name. */
export type MeasureValue = string | string[] | boolean

export interface Split {
  /** The field's edge where he moved it; none while it is as registered. */
  boundary?: Polygon
  /** From one edge of the field to another, with the bends he pulled. */
  line: Point[]
  crops: [PartCrop | null, PartCrop | null]
}

/**
 * A field he adds this year: the parcel he bought, or land he farms that isn't in his application yet.
 * Saved whole, once he has named it and given its crop.
 */
export interface NewField {
  id: string
  /** The registered farmland it sits on, or 'bought' for the parcel in his name. */
  landId: string
  polygon: Polygon
  /** The record's area, which is what counts, less the yard he left out. */
  areaHa: number
  name: string
  crop: Crop
  /** A house and its yard inside it, left out: not farmland. */
  yard?: Polygon
  /** He kept a boundary that takes this much of a neighbour's declared field: both wait for the paying agency. */
  neighbourHa?: number
}

// Only what people answered. Tasks, statuses and the estimate are derived.
export interface Answers {
  herd: { answer: YesNo | null; ownCount: number | null }
  river: { answer: YesNo | null; split: Split | null }
  /** No sends the correction: the land map's area counts until it is checked. */
  /** `strip`: his own outline of the road, when he moved GSA's. */
  road: { answer: YesNo | null; strip?: Polygon }
  /** Yes: household only, nothing to declare. */
  pigs: { answer: YesNo | null }
  /** Yes: payments go to the new account the bank reported. No: he gives the account. */
  bank: { answer: YesNo | null; account: string | null }
  /** Yes: he farms the parcel he bought, and adds it as a field. No: it stays out of this application. */
  bought: { answer: YesNo | null }
  /** The field in his late father's name: 'self' when he takes it to the land registry himself. Sending it to Jelena is a request. */
  inherited: { answer: 'self' | null }
  newFields: NewField[]
  /** Chosen measures and what each needs, keyed `${measureId}.${requirementId}`. `confirmed`: he has applied. */
  measures: { chosen: MeasureId[]; confirmed: boolean; inputs: Record<string, MeasureValue> }
  confirmed: Confirmable[]
  /** One specific problem sent on: to Jelena, or to the record's owner to check. */
  requests: Request[]
  attachedDocuments: string[]
  renewed: boolean
  declarationsSigned: boolean
  submittedAt: string | null
}

export interface Request {
  kind: 'jelena' | 'record_check'
  itemId: string
  note: string
  /** The value he says is right, when he typed one. */
  value?: string
  /** The paper he sent along with it, by name. */
  file?: string
  at: string
}

export interface HistoryEntry {
  at: string
  actor: Actor
  action: Action['type']
}

/**
 * Each act says who owns the next step: Jelena, another office, or the farmer. A referral moves
 * responsibility to the record's owner; only the owner's decision, recorded as the outcome, resolves a case.
 */
export type AdvisorAct = 'opened' | 'referred' | 'asked_farmer' | 'farmer_replied' | 'owner_decided'
/** The record owner's decision: the record changed to match the farmer, or it stays as it was. */
export type Outcome = 'changed' | 'kept'

export interface AdvisorLogEntry {
  caseId: string
  act: AdvisorAct
  at: string
  note?: string
  outcome?: Outcome
}

export interface AppState {
  version: 15
  scenarioId: ScenarioId
  role: Role
  /** Jelena's work on escalated cases. */
  advisor: { log: AdvisorLogEntry[] }
  answers: Answers
  /** Earlier answers, newest last, so his last answer can be undone. */
  past: Answers[]
  history: HistoryEntry[]
  /** The number on his receipt, given when he first submits and kept when he sends changes. */
  reference?: string
  /** What he submitted, while he is changing it: it stands until he sends his changes, and discarding them brings it back. */
  sent?: Answers
}

export type Action =
  | { type: 'set_scenario'; scenarioId: ScenarioId }
  | { type: 'set_role'; role: Role }
  /** `note`: what she asks the farmer for. */
  | { type: 'advisor_act'; caseId: string; act: AdvisorAct; outcome?: Outcome; note?: string }
  /** Takes back her last act on a case. */
  | { type: 'undo_advisor'; caseId: string }
  | { type: 'answer_herd'; answer: YesNo }
  | { type: 'set_herd_count'; count: number | null }
  | { type: 'send_to_jelena'; itemId: string; note: string; file?: string }
  /** He changed his mind: the problem leaves her desk and is his again. */
  | { type: 'take_back'; itemId: string }
  /** `what` names the record to correct, when the item holds several (his details). */
  | { type: 'ask_record_check'; itemId: string; what?: string; value?: string }
  | { type: 'answer_river'; answer: YesNo }
  | { type: 'set_split'; split: Split | null }
  | { type: 'answer_road'; answer: YesNo; strip?: Polygon }
  | { type: 'answer_pigs'; answer: YesNo }
  | { type: 'answer_bank'; answer: YesNo }
  | { type: 'set_bank_account'; account: string }
  | { type: 'answer_bought'; answer: YesNo }
  | { type: 'answer_inherited'; answer: 'self' | null }
  /** Prototype recording: replace the whole state with a prepared moment. */
  | { type: 'jump'; state: AppState }
  | { type: 'save_field'; field: NewField }
  | { type: 'remove_field'; id: string }
  /** Applying: only once everything each chosen measure needs is in. */
  | { type: 'choose_measures'; chosen: MeasureId[]; inputs?: Record<string, MeasureValue> }
  /** What he has chosen and typed so far, kept as he goes. Not applied until he applies. */
  | { type: 'draft_measures'; chosen: MeasureId[]; inputs: Record<string, MeasureValue> }
  | { type: 'save_measure'; measureId: MeasureId; inputs: Record<string, MeasureValue> }
  /** His reply to Jelena's question: here the file he sent, by name. */
  | { type: 'reply_to_jelena'; note: string; itemId?: string }
  | { type: 'undo' }
  | { type: 'confirm'; what: Confirmable }
  | { type: 'attach_document'; documentId: string }
  | { type: 'renew' }
  | { type: 'sign_declarations'; signed: boolean }
  | { type: 'submit' }
  | { type: 'amend' }
  | { type: 'discard_changes' }
  | { type: 'reset' }
