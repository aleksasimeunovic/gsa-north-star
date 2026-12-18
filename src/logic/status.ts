import type { FieldId, Measure, Requirement, Scenario } from '../data/scenarios'
import type { Answers, MeasureValue } from '../state/actions'
import type { CaseState } from './advisor'
import { roundHa, sameLine, scaledHa, splitField } from './geometry'

export type Status = 'complete' | 'action_required' | 'awaiting_verification'
export type ItemId =
  | 'bank'
  | 'details'
  | 'herd'
  | 'pigs'
  | 'calvings'
  | `field_${FieldId}`
  | 'field_bought'
  | `added_${string}`
  | 'measures'
  | 'receipts'

// Payment impact is separate from status: never colour or rank status by money.
export type ImpactReason = 'road_took_area' | 'road_pending_correction' | 'river_unsown'
export interface PaymentImpact {
  amountDinars: number // negative = less payment
  areaHa: number
  reason: ImpactReason
}

export type ItemDetail =
  | 'bank_unanswered'
  | 'bank_needs_account'
  | 'bank_new' // payments go to the new account the bank reported
  | 'bank_own' // he gave the account himself
  | 'calvings_to_confirm'
  | 'calvings_confirmed'
  | 'calvings_check' // he asked the registry to check
  | 'herd_unanswered'
  | 'herd_needs_count'
  | 'herd_confirmed'
  | 'herd_differs' // his value and the registry's are both kept
  | 'river_unanswered'
  | 'river_needs_split'
  | 'river_split_done'
  | 'river_past_land' // his edge goes past the registered farmland: both kept until the land registry checks
  | 'river_one_crop'
  | 'road_unanswered'
  | 'road_confirmed'
  | 'road_correction_requested'
  | 'road_strip_moved'
  | 'pigs_unanswered'
  | 'pigs_household'
  | 'pigs_declared'
  | 'inherit_unanswered' // the land registry lists the field in his late father's name: send it on, or sort it himself
  | 'inherit_self' // he takes his papers to the land registry himself
  | 'inherit_with_jelena' // Jelena has it
  | 'inherit_jelena_asks' // Jelena needs his inheritance decision
  | 'inherit_referred' // Jelena referred it to the land registry
  | 'inherit_settled' // the land registry decided, and Jelena recorded its decision
  | 'bought_unanswered'
  | 'bought_needs_field' // he farms it: name it and give its crop
  | 'bought_added'
  | 'bought_not_farmed'
  | 'added_field'
  | 'added_neighbour' // it overlaps a field a neighbour declares: both wait for the paying agency
  | 'details_correction' // he asked the record's owner to correct something unchanged since last year
  | 'measures_to_choose'
  | 'measures_chosen'
  | 'measures_incomplete' // a chosen measure still needs something, or an answer rules it out
  | 'receipts_to_confirm'
  | 'receipts_confirmed'
  | 'receipts_missing'
  | 'receipts_unreadable' // a receipt GSA can't read: he sends a clearer one before confirming

export interface Item {
  id: ItemId
  status: Status
  detail: ItemDetail
  paymentImpact?: PaymentImpact
  /** Both values, when his answer differs from a record. */
  conflict?: { record: number; his: number; owner: 'animal_registry' | 'land_map' }
  /** For measures: the chosen ones that still need him. */
  missing?: string[]
  /** Something is wrong and he must fix it, as opposed to work he simply hasn't done. */
  problem?: true
}

const plantRate = (s: Scenario) => s.measures.find((m) => m.id === 'plant_production')?.rateDinars ?? 0

function pigsItem(s: Scenario, a: Answers): Item | null {
  if (!s.pigs || s.pigs.registryCount === s.pigs.lastYearDeclared) return null
  if (a.pigs.answer === null) return { id: 'pigs', status: 'action_required', detail: 'pigs_unanswered' }
  return { id: 'pigs', status: 'complete', detail: a.pigs.answer === 'yes' ? 'pigs_household' : 'pigs_declared' }
}
export const impactOf = (s: Scenario, areaHa: number, reason: ImpactReason): PaymentImpact => ({
  amountDinars: -Math.round(areaHa * plantRate(s)),
  areaHa,
  reason,
})

function herdItem(s: Scenario, a: Answers): Item | null {
  if (!s.herd) return null
  const id = 'herd' as const
  const { answer, ownCount } = a.herd
  if (answer === null) return { id, status: 'action_required', detail: 'herd_unanswered' }
  if (answer === 'yes') return { id, status: 'complete', detail: 'herd_confirmed' }
  if (ownCount === null || ownCount < 0) return { id, status: 'action_required', detail: 'herd_needs_count' }
  if (ownCount === s.herd.registryCount) return { id, status: 'complete', detail: 'herd_confirmed' }
  // A record never overwrites his answer, and his answer never overwrites the record. The registry settles it.
  return { id, status: 'awaiting_verification', detail: 'herd_differs', conflict: { record: s.herd.registryCount, his: ownCount, owner: 'animal_registry' } }
}

/**
 * A field the land registry still lists in his late father's name. Only the registry can change the owner,
 * so it is never his to answer in GSA: he sends it to Jelena or takes it to the registry himself. Either way
 * only this field's owner waits, its area keeps counting (assumption), and the rest stays submittable.
 * When Jelena needs something from him, it is his to do again; Milan reads the same state she does.
 */
function inheritedItem(s: Scenario, a: Answers, jelena: CaseState | null): Item | null {
  if (!s.inherited) return null
  const id = `field_${s.inherited.fieldId}` as const
  const wait = (detail: ItemDetail): Item => ({ id, status: 'awaiting_verification', detail })
  if (jelena === 'waiting_farmer') return { id, status: 'action_required', detail: 'inherit_jelena_asks' }
  if (jelena === 'waiting_office') return wait('inherit_referred')
  if (jelena === 'resolved') return { id, status: 'complete', detail: 'inherit_settled' }
  if (jelena === 'assigned') return wait('inherit_with_jelena')
  if (a.inherited.answer === 'self') return wait('inherit_self')
  return { id, status: 'action_required', detail: 'inherit_unanswered' }
}

export function riverSplitComplete(s: Scenario, a: Answers): boolean {
  const field = s.fields.find((f) => f.id === 'river')
  const split = a.river.split
  if (!field || !split || !split.crops[0] || !split.crops[1]) return false
  // Two crops means two different crops.
  if (split.crops[0] === split.crops[1]) return false
  return splitField(field.polygon, split.line, field.areaHa) !== null
}

/** A field with a detected change gets its own item. */
function changedFieldItem(s: Scenario, a: Answers, id: FieldId): Item | null {
  const field = s.fields.find((f) => f.id === id)!
  const signal = field.signal
  const itemId = `field_${id}` as const
  if (signal?.kind === 'satellite_difference') {
    // Satellite only flags. Milan decides what he planted.
    const r = a.river
    if (r.answer === null) return { id: itemId, status: 'action_required', detail: 'river_unanswered' }
    if (r.answer === 'yes') {
      if (!riverSplitComplete(s, a)) return { id: itemId, status: 'action_required', detail: 'river_needs_split' }
      // Land with nothing sown doesn't count for plant production (assumption), so the part he left is a lower payment.
      const split = a.river.split!
      const empty = split.crops.indexOf('unsown')
      const areas = splitField(field.polygon, split.line, field.areaHa)!.areasHa
      const impact = empty >= 0 ? { paymentImpact: impactOf(s, areas[empty], 'river_unsown') } : {}
      // A record never overwrites his answer: past the registered farmland, both are kept until it's checked.
      if (field.claimedHa !== undefined)
        return { id: itemId, status: 'awaiting_verification', detail: 'river_past_land', ...impact, conflict: { record: field.areaHa, his: field.claimedHa, owner: 'land_map' } }
      return { id: itemId, status: 'complete', detail: 'river_split_done', ...impact }
    }
    // No: his declaration stands. The satellite never decides what he planted.
    return { id: itemId, status: 'complete', detail: 'river_one_crop' }
  }
  if (signal?.kind === 'road_strip') {
    const r = a.road
    if (r.answer === null) return { id: itemId, status: 'action_required', detail: 'road_unanswered' }
    if (r.answer === 'yes' && r.strip && !sameLine(r.strip, signal.stripPolygon)) {
      const his = scaledHa(signal.stripPolygon, signal.stripHa, r.strip, field.polygon)
      // A wider road than the land map's is his to declare: less land, nothing to check.
      if (his >= signal.stripHa) return { id: itemId, status: 'complete', detail: 'road_confirmed', paymentImpact: impactOf(s, his, 'road_took_area') }
      // A narrower one is a correction: the land map's strip counts until the land registry checks his.
      return {
        id: itemId,
        status: 'awaiting_verification',
        detail: 'road_strip_moved',
        paymentImpact: impactOf(s, signal.stripHa, 'road_pending_correction'),
        conflict: { record: roundHa(field.areaHa - signal.stripHa), his: roundHa(field.areaHa - his), owner: 'land_map' },
      }
    }
    if (r.answer === 'yes') {
      return { id: itemId, status: 'complete', detail: 'road_confirmed', paymentImpact: impactOf(s, signal.stripHa, 'road_took_area') }
    }
    // No sends the correction. The land map stays the official record until the correction is checked.
    return {
      id: itemId,
      status: 'awaiting_verification',
      detail: 'road_correction_requested',
      paymentImpact: impactOf(s, signal.stripHa, 'road_pending_correction'),
      conflict: { record: roundHa(field.areaHa - signal.stripHa), his: field.areaHa, owner: 'land_map' },
    }
  }
  return null
}

const empty = (v: MeasureValue | undefined) => v === undefined || v === '' || v === false || (Array.isArray(v) && v.length === 0)

/** A requirement he sees: always, or once another answer makes it needed. */
export const shown = (m: Measure, r: Requirement, inputs: Answers['measures']['inputs']) =>
  !r.when || inputs[`${m.id}.${r.when.id}`] === r.when.value

/** What he still has to add for a measure, and whether an answer rules it out. */
export function measureGaps(m: Measure, inputs: Answers['measures']['inputs']): { missing: string[]; ruledOut: boolean } {
  const visible = m.requirements.filter((r) => r.kind !== 'auto' && shown(m, r, inputs))
  return {
    missing: visible.filter((r) => empty(inputs[`${m.id}.${r.id}`])).map((r) => r.id),
    ruledOut: visible.some((r) => r.blocks !== undefined && inputs[`${m.id}.${r.id}`] === r.blocks),
  }
}

/** Everything a measure needs is in, so he can apply for it. */
export function readyToApply(m: Measure, inputs: Answers['measures']['inputs']) {
  const g = measureGaps(m, inputs)
  return !g.ruledOut && g.missing.length === 0
}

/** Measures that fit his farm. */
export const fitting = (s: Scenario) => s.measures.filter((m) => m.fits)

/**
 * Choosing measures and filling in what each needs is one task, and it is done only when he has applied.
 * He can apply only once every chosen measure has everything it needs; until then `missing` lists the ones
 * that still need him. What he typed is kept as he goes, and changing anything means applying again.
 */
export function measuresItem(s: Scenario, a: Answers): Item {
  const m = a.measures
  const open = fitting(s).filter((x) => m.chosen.includes(x.id) && !readyToApply(x, m.inputs))
  if (open.length) {
    const ruledOut = open.some((x) => measureGaps(x, m.inputs).ruledOut)
    return { id: 'measures', status: 'action_required', detail: 'measures_incomplete', missing: open.map((x) => x.id), ...(ruledOut ? { problem: true as const } : {}) }
  }
  return m.confirmed ? { id: 'measures', status: 'complete', detail: 'measures_chosen' } : { id: 'measures', status: 'action_required', detail: 'measures_to_choose' }
}

/** The bank closed the account payments go to and reported a new one: one question, his own account only if No. */
function bankItem(s: Scenario, a: Answers): Item | null {
  if (!s.generalData.account) return null
  const { answer, account } = a.bank
  if (answer === null) return { id: 'bank', status: 'action_required', detail: 'bank_unanswered' }
  if (answer === 'yes') return { id: 'bank', status: 'complete', detail: 'bank_new' }
  return account ? { id: 'bank', status: 'complete', detail: 'bank_own' } : { id: 'bank', status: 'action_required', detail: 'bank_needs_account' }
}

/**
 * The calvings the cow payment is worked out on are the animal registry's official record, which he can't
 * change, only ask to be checked. So they're reused without asking (shown in "Kept from last year" in Animals)
 * and become an item only once he asks the registry to check, which then waits for the registry.
 */
function calvingsItem(s: Scenario, a: Answers): Item | null {
  if (!s.herd) return null
  if (a.requests.some((r) => r.kind === 'record_check' && r.itemId === 'calvings')) return { id: 'calvings', status: 'awaiting_verification', detail: 'calvings_check' }
  return null
}

function confirmedItem(id: ItemId, done: boolean, todo: ItemDetail, ok: ItemDetail): Item {
  return done ? { id, status: 'complete', detail: ok } : { id, status: 'action_required', detail: todo }
}

/** Unchanged since last year with nothing to declare: reused without asking, so never a task. */
export const UNCHANGED = ['holder', 'place', 'active'] as const
export type Unchanged = (typeof UNCHANGED)[number]
export const correctionAsked = (a: Answers, what: Unchanged) => a.requests.some((r) => r.kind === 'record_check' && r.itemId === 'details' && r.note === what)
/** The value he gave in a correction to a record (or '' if he asked without one), or null if he hasn't asked. */
export function correctionOf(a: Answers, itemId: string, what = ''): string | null {
  const r = a.requests.find((x) => x.kind === 'record_check' && x.itemId === itemId && x.note === what)
  return r ? (r.value ?? '') : null
}

/**
 * The parcel the land registry now shows in his name. A fact with its source; whether he farms it is his
 * question. Yes needs the field named and its crop given; No leaves it out with that reason.
 */
function boughtItem(s: Scenario, a: Answers): Item | null {
  if (!s.bought) return null
  const id = 'field_bought' as const
  if (a.bought.answer === null) return { id, status: 'action_required', detail: 'bought_unanswered' }
  if (a.bought.answer === 'no') return { id, status: 'complete', detail: 'bought_not_farmed' }
  return a.newFields.some((f) => f.landId === 'bought')
    ? { id, status: 'complete', detail: 'bought_added' }
    : { id, status: 'action_required', detail: 'bought_needs_field' }
}

/**
 * Every item gets a status. Pure: derived from scenario + answers, never stored.
 * A task exists only if it needs his input this year: a change a record shows, or something he declares
 * every year under liability (cows that calved, his receipts). What is unchanged and declares nothing (name,
 * address, active farmer, fields nothing has changed on) is reused without asking and isn't an item, unless
 * he asked for a correction, which then waits for the record's owner.
 */
export function deriveItems(s: Scenario, a: Answers, jelena: CaseState | null = null): Item[] {
  const items: Item[] = []
  const add = (i: Item | null) => i && items.push(i)

  // Your details
  add(bankItem(s, a))
  if (UNCHANGED.some((w) => correctionAsked(a, w))) add({ id: 'details', status: 'awaiting_verification', detail: 'details_correction' })

  // Animals
  add(herdItem(s, a))
  add(pigsItem(s, a))
  add(calvingsItem(s, a))

  // Land
  s.fields.forEach((f) => add(changedFieldItem(s, a, f.id)))
  add(boughtItem(s, a))
  // Last in Land: the one problem that needs a person, not an answer.
  add(inheritedItem(s, a, jelena))
  // A field he added is saved whole, so it is done; he can still change or remove it.
  // One that overlaps a neighbour's field waits for the paying agency: a thing to look at, never a block.
  a.newFields
    .filter((f) => f.landId !== 'bought')
    .forEach((f) => add(f.neighbourHa ? { id: `added_${f.id}`, status: 'awaiting_verification', detail: 'added_neighbour' } : { id: `added_${f.id}`, status: 'complete', detail: 'added_field' }))

  // Measures
  // GSA's suggestions sit at the top of choosing measures, so he sees them with the rest.
  items.push(measuresItem(s, a))

  // Documents: one task for his receipts. An unreadable one is an error inside it, fixed before he confirms.
  const missing = s.documents.some((d) => !d.attached && !a.attachedDocuments.includes(d.id))
  const unreadable = s.documents.some((d) => d.attached && d.unreadable) && !a.attachedDocuments.includes('unreadable_receipt')
  add(
    missing
      ? { id: 'receipts', status: 'action_required', detail: 'receipts_missing', problem: true }
      : unreadable
        ? { id: 'receipts', status: 'action_required', detail: 'receipts_unreadable', problem: true }
        : confirmedItem('receipts', a.confirmed.includes('receipts'), 'receipts_to_confirm', 'receipts_confirmed'),
  )
  return items
}

/** Fitting measures first, then the rest. The full list always stays. */
export function orderMeasures(measures: Measure[]): Measure[] {
  return [...measures].sort((x, y) => Number(y.fits) - Number(x.fits))
}
