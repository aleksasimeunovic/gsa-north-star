import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { Action, Actor, Answers, AppState } from './actions'
import { derive } from '../logic/derive'
import { caseState, SENT_ITEM, caseIdOf } from '../logic/advisor'
import { referenceNumber, submitCheck } from '../logic/submit'
import { loadSavedAt, loadState, saveSavedAt, saveState } from './persist'
import { type ScenarioId } from '../data/scenarios'

export const emptyAnswers = (): Answers => ({
  herd: { answer: null, ownCount: null },
  river: { answer: null, split: null },
  road: { answer: null },
  pigs: { answer: null },
  bank: { answer: null, account: null },
  bought: { answer: null },
  inherited: { answer: null },
  newFields: [],
  measures: { chosen: [], confirmed: false, inputs: {} },
  confirmed: [],
  requests: [],
  attachedDocuments: [],
  renewed: false,
  declarationsSigned: false,
  submittedAt: null,
})

export const initialState = (): AppState => ({
  version: 15,
  scenarioId: 'second_year',
  role: 'farmer',
  advisor: { log: [] },
  answers: emptyAnswers(),
  past: [],
  history: [],
})


export const fresh = (scenarioId: ScenarioId): AppState => ({ ...initialState(), scenarioId, answers: emptyAnswers() })

/** Answers that can be taken back with Undo. Prototype, advisor and submit actions can't. */
export const UNDOABLE = new Set<Action['type']>([
  'answer_herd', 'set_herd_count', 'answer_river', 'set_split', 'answer_road',
  'answer_pigs', 'confirm', 'attach_document', 'ask_record_check', 'choose_measures', 'save_measure',
  'answer_bank', 'set_bank_account', 'answer_bought', 'answer_inherited', 'save_field', 'remove_field',
])
const PAST_LIMIT = 20

const addUnique = <T,>(list: T[], item: T) => (list.includes(item) ? list : [...list, item])

const withoutHelp = (a: Answers, itemId: string) => a.requests.filter((r) => r.kind !== 'jelena' || r.itemId !== itemId)

function reduceAnswers(a: Answers, action: Action, at: string): Answers {
  switch (action.type) {
    case 'answer_herd':
      // "No" always asks for his own number afresh.
      return { ...a, herd: { answer: action.answer, ownCount: action.answer === 'no' ? null : a.herd.ownCount } }
    case 'set_herd_count':
      return { ...a, herd: { ...a.herd, ownCount: action.count } }
    case 'send_to_jelena':
      // Asked again, it is one problem, with what he says now.
      return { ...a, requests: [...withoutHelp(a, action.itemId), { kind: 'jelena', itemId: action.itemId, note: action.note, at, ...(action.file ? { file: action.file } : {}) }] }
    case 'take_back':
      return { ...a, requests: withoutHelp(a, action.itemId) }
    case 'ask_record_check': {
      // A new value for the same record replaces the one he gave before.
      const same = (r: Answers['requests'][number]) => r.kind === 'record_check' && r.itemId === action.itemId && r.note === (action.what ?? '')
      const prev = a.requests.find(same)
      if (prev && prev.value === action.value) return a
      const req = { kind: 'record_check' as const, itemId: action.itemId, note: action.what ?? '', at, ...(action.value !== undefined ? { value: action.value } : {}) }
      return { ...a, requests: [...a.requests.filter((r) => !same(r)), req] }
    }
    case 'answer_river':
      return { ...a, river: { ...a.river, answer: action.answer } }
    case 'set_split':
      return { ...a, river: { ...a.river, split: action.split } }
    case 'answer_road':
      return { ...a, road: { answer: action.answer, ...(action.strip ? { strip: action.strip } : {}) } }
    case 'answer_pigs':
      return { ...a, pigs: { answer: action.answer } }
    case 'answer_bank':
      // "No" always asks for the account afresh.
      return { ...a, bank: { answer: action.answer, account: action.answer === 'no' ? null : a.bank.account } }
    case 'set_bank_account':
      return { ...a, bank: { ...a.bank, account: action.account } }
    case 'answer_bought':
      // No takes the parcel out again, with anything he drew on it.
      return { ...a, bought: { answer: action.answer }, newFields: action.answer === 'no' ? a.newFields.filter((f) => f.landId !== 'bought') : a.newFields }
    case 'answer_inherited':
      return { ...a, inherited: { answer: action.answer } }
    case 'save_field':
      return { ...a, newFields: [...a.newFields.filter((f) => f.id !== action.field.id), action.field] }
    case 'remove_field':
      return { ...a, newFields: a.newFields.filter((f) => f.id !== action.id) }
    case 'choose_measures':
      // Nothing is filled in for him: GSA prepares, only Milan declares. A suggestion's fields are one tap away.
      return { ...a, measures: { chosen: action.chosen, confirmed: true, inputs: action.inputs ?? a.measures.inputs } }
    case 'save_measure':
      return { ...a, measures: { ...a.measures, inputs: { ...a.measures.inputs, ...action.inputs } } }
    case 'reply_to_jelena':
      return a
    case 'confirm':
      return { ...a, confirmed: addUnique(a.confirmed, action.what) }
    case 'attach_document':
      // Uploading them is confirming them.
      return {
        ...a,
        attachedDocuments: addUnique(a.attachedDocuments, action.documentId),
        confirmed: action.documentId === 'input_receipts' ? addUnique(a.confirmed, 'receipts') : a.confirmed,
      }
    case 'renew':
      return { ...a, renewed: true }
    case 'sign_declarations':
      return { ...a, declarationsSigned: action.signed }
    case 'submit':
      return { ...a, submittedAt: at }
    case 'amend':
      return { ...a, submittedAt: null, declarationsSigned: false }
    default:
      return a
  }
}

type Stamped = { action: Action; at: string }

export function reducer(state: AppState, { action, at }: Stamped): AppState {
  // Prototype controls: keep role and notes, start the scenario fresh.
  const keep = { role: state.role }
  if (action.type === 'reset') return { ...fresh(state.scenarioId), ...keep }
  if (action.type === 'set_scenario') return { ...fresh(action.scenarioId), ...keep }
  if (action.type === 'set_role') return { ...state, role: action.role }
  if (action.type === 'jump') return action.state
  if (action.type === 'advisor_act') {
    // Resolved needs the record owner's decision, and only after the case was referred to that owner.
    if (action.act === 'owner_decided' && (!action.outcome || caseState(state.advisor.log, action.caseId) !== 'waiting_office')) return state
    const entry = { caseId: action.caseId, act: action.act, at, ...(action.outcome ? { outcome: action.outcome } : {}), ...(action.note ? { note: action.note } : {}) }
    // The paying agency took his receipt as it is: there is nothing left for him to send again.
    const accepted = action.caseId === caseIdOf('receipts') && action.act === 'owner_decided' && action.outcome === 'changed'
    const answers = accepted ? { ...state.answers, attachedDocuments: addUnique(state.answers.attachedDocuments, 'unreadable_receipt') } : state.answers
    return { ...state, answers, advisor: { log: [...state.advisor.log, entry] } }
  }
  if (action.type === 'undo_advisor') {
    // Only her own last act: once the farmer has answered it, there is nothing to take back.
    const last = state.advisor.log.map((l) => l.caseId === action.caseId && l.act !== 'opened').lastIndexOf(true)
    return last < 0 || state.advisor.log[last].act === 'farmer_replied' ? state : { ...state, advisor: { log: state.advisor.log.filter((_, i) => i !== last) } }
  }
  // His reply goes back to Jelena: the next action is hers again.
  if (action.type === 'reply_to_jelena') {
    return {
      ...state,
      advisor: { log: [...state.advisor.log, { caseId: caseIdOf(action.itemId ?? SENT_ITEM), act: 'farmer_replied', at, note: action.note }] },
      history: [...state.history, { at, actor: 'Milan', action: action.type }],
    }
  }
  // Kept as he types, so it is neither an answer to undo nor a line in the history. Ticking a measure is his
  // choice: once everything a ticked measure needs is in, it is applied, with no separate apply button.
  if (action.type === 'draft_measures') {
    return { ...state, answers: { ...state.answers, measures: { chosen: action.chosen, inputs: action.inputs, confirmed: action.chosen.length > 0 } } }
  }
  if (action.type === 'undo') {
    const prev = state.past[state.past.length - 1]
    if (!prev) return state
    return { ...state, answers: prev, past: state.past.slice(0, -1), history: [...state.history, { at, actor: 'Milan', action: 'undo' }] }
  }
  // Submission only goes through when nothing blocks it.
  if (action.type === 'submit') {
    const d = derive(state)
    if (!submitCheck(d.readiness, state.answers.declarationsSigned).canSubmit) return state
  }
  // His submitted application stands while he changes it, and comes back whole if he discards the changes.
  if (action.type === 'discard_changes') {
    if (!state.sent) return state
    return { ...state, answers: state.sent, sent: undefined, past: [], history: [...state.history, { at, actor: 'Milan', action: action.type }] }
  }
  const actor: Actor = state.role === 'advisor' ? 'Jelena' : 'Milan'
  const answers = reduceAnswers(state.answers, action, at)
  // Sent again or taken back, her side of it starts afresh.
  const log = action.type === 'send_to_jelena' || action.type === 'take_back' ? state.advisor.log.filter((l) => l.caseId !== caseIdOf(action.itemId)) : state.advisor.log
  return withoutAnswered({
    ...state,
    advisor: { log },
    answers,
    past: UNDOABLE.has(action.type) && answers !== state.answers ? [...state.past, state.answers].slice(-PAST_LIMIT) : state.past,
    history: [...state.history, { at, actor, action: action.type }],
    ...(action.type === 'submit' ? { reference: state.reference ?? referenceNumber(at), sent: undefined } : {}),
    ...(action.type === 'amend' ? { sent: state.answers, past: [] } : {}),
  })
}

/** A question he asked Jelena about and has answered since is no longer hers to work on, unless it is already settled. */
function withoutAnswered(state: AppState): AppState {
  const asked = state.answers.requests.filter((r) => r.kind === 'jelena' && r.itemId !== SENT_ITEM && caseState(state.advisor.log, caseIdOf(r.itemId)) !== 'resolved')
  if (!asked.length) return state
  const items = derive(state).items
  const over = asked.filter((r) => items.find((i) => i.id === r.itemId)?.status !== 'action_required').map((r) => r.itemId)
  if (!over.length) return state
  return {
    ...state,
    answers: { ...state.answers, requests: state.answers.requests.filter((r) => r.kind !== 'jelena' || !over.includes(r.itemId)) },
    advisor: { log: state.advisor.log.filter((l) => !over.some((id) => l.caseId === caseIdOf(id))) },
  }
}

/** What the quiet save line says: nothing yet, working, saved (when), or not saved. */
export interface SaveState {
  status: 'idle' | 'saving' | 'saved' | 'failed'
  at: string | null
  retry: () => void
}

/** How long "Saving…" stays, so he sees it happen. */
const SAVING_MS = 450
/** How often a failed save tries again by itself. */
const RETRY_MS = 8000

export function useStore() {
  const [stored] = useState(loadState)
  const [state, rawDispatch] = useReducer(reducer, undefined, () => stored ?? fresh('second_year'))
  const [at, setAt] = useState<string | null>(() => (stored ? loadSavedAt() : null))
  const [status, setStatus] = useState<SaveState['status']>(() => (stored && loadSavedAt() ? 'saved' : 'idle'))
  const arrived = useRef(state)
  const latest = useRef(state)
  latest.current = state

  const save = useCallback((quiet: boolean) => {
    const ok = saveState(latest.current)
    if (!ok) return setStatus('failed')
    // On arrival nothing changed, so nothing is said.
    if (quiet) return
    const now = new Date().toISOString()
    saveSavedAt(now)
    setAt(now)
    setStatus('saving')
  }, [])

  useEffect(() => save(state === arrived.current), [state, save])
  useEffect(() => {
    if (status === 'saving') {
      const t = window.setTimeout(() => setStatus('saved'), SAVING_MS)
      return () => window.clearTimeout(t)
    }
    if (status === 'failed') {
      const t = window.setInterval(() => save(false), RETRY_MS)
      return () => window.clearInterval(t)
    }
  }, [status, at, save])

  const dispatch = useCallback((action: Action) => rawDispatch({ action, at: new Date().toISOString() }), [])
  const saving: SaveState = { status, at, retry: () => save(false) }
  return { state, dispatch, saving }
}
