import { SEED_CASES } from '../data/advisorCases'
import { HELP_CASES, MILAN_CASE, SCENARIOS, type CaseKind, type Office, type Polygon } from '../data/scenarios'
import type { AdvisorAct, AdvisorLogEntry, AppState, Outcome } from '../state/actions'
import type { EvidenceSource } from './opening'

export interface HistoryLine {
  at: string
  /** The farmer, or Jelena. */
  actor: string
  action: string // action type or advisor act, turned into words by copy
}

/**
 * Who owns the next action: needs Jelena, referred to the record's owner (awaiting its response: one state,
 * since both say the same thing), needs the farmer, resolved (with the owner's decision as the outcome).
 */
export type CaseState = 'assigned' | 'waiting_office' | 'waiting_farmer' | 'resolved'

export interface AdvisorCase {
  id: string
  farmer: string
  /** The question on Milan's application it is about. */
  itemId?: string
  kind: CaseKind
  owner: Office
  sentAt: string
  note: string
  /** The farmer can't submit until this is sorted. */
  blocksSubmission: boolean
  deadline: string
  state: CaseState
  /** What happened on this case, and nothing else. */
  events: HistoryLine[]
  /** Everything on the application, this case included. */
  activity: HistoryLine[]
  /** What the farmer sent when she asked: a file, by name. */
  reply?: string
  /** The record owner's decision, once there is one. */
  outcome?: Outcome
  /** When she should chase the office, once referred. */
  followUp?: string
  /** For an invented case: where the record comes from, and both sides of it. Milan's comes from his application. */
  facts?: { evidence: { source: EvidenceSource; on?: string }; record: string; says: string }
  /** The parcel, for the map. */
  parcel?: Polygon
}

/** The name on her desk: "Ask Milan for a document". */
export const firstName = (farmer: string) => farmer.split(' ')[0]

const STATE_OF: Partial<Record<AdvisorAct, CaseState>> = {
  referred: 'waiting_office',
  asked_farmer: 'waiting_farmer',
  farmer_replied: 'assigned',
  owner_decided: 'resolved',
}

const DAY_MS = 86_400_000
/**
 * When to chase the record's owner: halfway between the referral and the application deadline, so an answer
 * still leaves the farmer time to act. Worked out from the deadline, not from a policy number.
 */
export function followUpDate(referredOn: string, deadline: string): string {
  const from = Date.parse(`${referredOn}T00:00:00Z`)
  const to = Date.parse(`${deadline}T00:00:00Z`)
  return new Date(from + Math.floor((to - from) / DAY_MS / 2) * DAY_MS).toISOString().slice(0, 10)
}

/** Everything done on one case: what an invented one arrives with, then what she did here. */
const caseLog = (log: AdvisorLogEntry[], caseId: string) => [...(SEED_CASES.find((c) => c.id === caseId)?.log ?? []), ...log.filter((l) => l.caseId === caseId)]

/** A case is Jelena's until an act hands the next step to someone else. Opening it changes nothing. */
export function caseState(log: AdvisorLogEntry[], caseId: string): CaseState {
  const acts = caseLog(log, caseId).filter((l) => STATE_OF[l.act])
  return acts.length ? STATE_OF[acts[acts.length - 1].act]! : 'assigned'
}

/** The item Milan sends Jelena: Dedovina, still in his late father's name. */
export const SENT_ITEM = 'field_upper'

/** The record owner's decision on Milan's Dedovina, once Jelena has recorded it. */
export function milanOutcome(state: AppState): Outcome | null {
  return [...state.advisor.log].reverse().find((l) => l.caseId === MILAN_CASE.id && l.act === 'owner_decided')?.outcome ?? null
}

/** What Milan sees on his item: the same state as Jelena's queue, or null if he hasn't sent it. */
export const milanCaseState = (state: AppState): CaseState | null => helpState(state, SENT_ITEM)

/** The case a question of his is on her desk. */
export const caseIdOf = (itemId: string) => (itemId === SENT_ITEM ? MILAN_CASE.id : `milan_${itemId}`)

/** Whether he can ask her about it at all. */
export const canAsk = (itemId: string) => itemId === SENT_ITEM || itemId in HELP_CASES

/** Where a question he asked her about stands, or null if he hasn't. */
export function helpState(state: AppState, itemId: string): CaseState | null {
  const sent = state.answers.requests.some((r) => r.kind === 'jelena' && r.itemId === itemId)
  return sent ? caseState(state.advisor.log, caseIdOf(itemId)) : null
}

/** The case he sent her last, to open her desk on. */
export const lastAsked = (state: AppState): string | null => {
  const r = [...state.answers.requests].reverse().find((x) => x.kind === 'jelena' && canAsk(x.itemId))
  return r ? caseIdOf(r.itemId) : null
}

/** Questions someone else has the next step on: still his to answer in the end, but not what he does next. */
export const askedAbout = (state: AppState): string[] =>
  state.answers.requests.filter((r) => r.kind === 'jelena' && r.itemId !== SENT_ITEM && ['assigned', 'waiting_office'].includes(helpState(state, r.itemId)!)).map((r) => r.itemId)

const STATE_RANK: Record<CaseState, number> = { assigned: 0, waiting_farmer: 1, waiting_office: 2, resolved: 3 }

/** Hers first; among hers, what blocks submission, then the nearest deadline, then the oldest. Waiting on others after. */
export function byPriority(x: AdvisorCase, y: AdvisorCase): number {
  return (
    STATE_RANK[x.state] - STATE_RANK[y.state] ||
    Number(y.blocksSubmission) - Number(x.blocksSubmission) ||
    x.deadline.localeCompare(y.deadline) ||
    x.sentAt.localeCompare(y.sentAt)
  )
}

/** The same line twice in a row is one thing that happened, said once, with its last time. */
export function withoutRepeats(lines: HistoryLine[]): HistoryLine[] {
  return lines.filter((l, i) => {
    const next = lines[i + 1]
    return !next || next.action !== l.action || next.actor !== l.actor
  })
}

const byTime = (x: HistoryLine, y: HistoryLine) => x.at.localeCompare(y.at)

/**
 * Jelena's queue: only problems a farmer sent her, each with its context.
 * Milan's case appears once he has sent it, with his own values, note and history; the rest are invented.
 */
export function advisorQueue(state: AppState): AdvisorCase[] {
  const { today, window: w } = SCENARIOS[state.scenarioId]
  const before = state.history.map((h): HistoryLine => ({ at: h.at, actor: h.actor, action: h.action }))
  const his = state.answers.requests
    .filter((r) => r.kind === 'jelena' && canAsk(r.itemId))
    .map((r) => ({
      ...(r.itemId === SENT_ITEM ? MILAN_CASE : { ...HELP_CASES[r.itemId], id: caseIdOf(r.itemId), farmer: MILAN_CASE.farmer, blocksSubmission: true, parcel: HELP_CASES[r.itemId].parcel }),
      itemId: r.itemId,
      sentAt: r.at,
      note: r.note,
      file: r.file,
      facts: undefined,
      before,
    }))
  const cases = [
    ...his,
    ...SEED_CASES.map(({ evidence, record, says, log: _, ...c }) => ({ ...c, itemId: undefined, file: undefined, facts: { evidence, record, says }, before: [] as HistoryLine[], parcel: undefined })),
  ]
  return cases
    .map(({ before, file, ...c }): AdvisorCase => {
      const log = caseLog(state.advisor.log, c.id)
      const last = (act: AdvisorAct) => [...log].reverse().find((l) => l.act === act)
      const st = caseState(state.advisor.log, c.id)
      const referred = last('referred')
      const farmer = firstName(c.farmer)
      const acts = log.map((l) => ({ at: l.at, actor: l.act === 'farmer_replied' ? farmer : 'Jelena', action: l.act as string }))
      const arrived = { at: c.sentAt, actor: farmer, action: 'send_to_jelena' }
      // Dates follow the prototype clock: a referral made today counts from the scenario's today.
      const on = referred && (referred.at.slice(0, 10) > today ? today : referred.at.slice(0, 10))
      return {
        ...c,
        deadline: w.closes,
        state: st,
        reply: last('farmer_replied')?.note ?? file,
        outcome: last('owner_decided')?.outcome,
        ...(st === 'waiting_office' && on ? { followUp: followUpDate(on, w.closes) } : {}),
        events: withoutRepeats([arrived, ...acts.filter((l) => l.action !== 'opened')].sort(byTime)),
        activity: withoutRepeats([...(before.length ? before.filter((h) => h.action !== 'reply_to_jelena') : [arrived]), ...acts].sort(byTime)),
      }
    })
    .sort(byPriority)
}

/** A farmer Jelena works with: what they sent her, how much of it waits on her, and whether GSA holds their application. */
export interface AdvisorFarmer {
  name: string
  cases: AdvisorCase[]
  /** Cases where the next action is hers. */
  needsHer: number
  /** Cases where someone else acts next (the farmer or an office). */
  waiting: number
  resolved: number
  /** Only Milan's application is in this scenario. */
  hasApplication: boolean
}

/** Every farmer with a case, and Milan whose application she can open; the ones who need her first. */
export function advisorFarmers(state: AppState): AdvisorFarmer[] {
  const cases = advisorQueue(state)
  const names = [...new Set([MILAN_CASE.farmer, ...cases.map((c) => c.farmer)])]
  return names
    .map((name): AdvisorFarmer => {
      const own = cases.filter((c) => c.farmer === name)
      return {
        name,
        cases: own,
        needsHer: own.filter((c) => c.state === 'assigned').length,
        waiting: own.filter((c) => c.state === 'waiting_farmer' || c.state === 'waiting_office').length,
        resolved: own.filter((c) => c.state === 'resolved').length,
        hasApplication: name === MILAN_CASE.farmer,
      }
    })
    .sort((x, y) => y.needsHer - x.needsHer || y.waiting - x.waiting)
}
