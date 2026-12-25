import type { Scenario } from '../data/scenarios'
import type { CaseState } from './advisor'
import type { Item } from './status'

/** Who has a thing that waits: the one place every screen asks. */
export type Holder = 'jelena' | 'bank' | 'animal_registry' | 'land_registry' | 'paying_agency' | 'farm_register'

export function holderOf(item: Pick<Item, 'id' | 'detail'>): Holder {
  if (item.detail === 'inherit_with_jelena') return 'jelena'
  if (item.id === 'herd' || item.id === 'calvings') return 'animal_registry'
  if (item.detail === 'details_correction') return 'farm_register'
  if (item.detail === 'added_neighbour') return 'paying_agency'
  return 'land_registry'
}

/** Everyone a problem passes through, in order, and who has it now. `null`: it is settled. */
export type Stop = 'farmer' | Holder
export interface Track {
  stops: Stop[]
  now: Stop | null
}

/** Who has the next step on a problem sent to Jelena. The same rule draws Milan's card and her desk. */
export const NOW_OF: Record<CaseState, (owner: Holder) => Stop | null> = {
  assigned: () => 'jelena',
  waiting_farmer: () => 'farmer',
  waiting_office: (owner) => owner,
  resolved: () => null,
}
export const caseTrack = (state: CaseState, owner: Holder): Track => ({ stops: ['farmer', 'jelena', owner], now: NOW_OF[state](owner) })

/** Who acts next on something that waits. Jelena is on the way only when he sent it to her, or still can. */
export function trackOf(item: Pick<Item, 'id' | 'detail'>, jelena: CaseState | null = null): Track {
  if (item.detail.startsWith('inherit_')) {
    if (jelena) return caseTrack(jelena, 'land_registry')
    if (item.detail === 'inherit_self') return { stops: ['farmer', 'land_registry'], now: 'farmer' }
    return { stops: ['farmer', 'jelena', 'land_registry'], now: 'farmer' }
  }
  const who = holderOf(item)
  return { stops: ['farmer', who], now: who }
}

/** Only an overlap he chose to keep is his to change while he waits; everything else is with its office. */
export const canActOn = (item: Pick<Item, 'detail'>) => item.detail === 'added_neighbour'

/**
 * What counts while a check is pending. `area`: the hectares that count now, what that takes off the payment and
 * what comes back if they agree with him. `none`: his estimate is the same either way. Worked out, never invented.
 */
export type Meanwhile = { kind: 'none' } | { kind: 'area'; countsHa: number; backHa: number; lessDinars: number } | { kind: 'left_out'; ha: number; moreDinars: number }

export function meanwhile(s: Scenario, item: Item): Meanwhile {
  const rate = s.measures.find((m) => m.id === 'plant_production')?.rateDinars ?? 0
  const c = item.conflict
  if (c && c.owner === 'land_map' && c.his !== c.record)
    return { kind: 'area', countsHa: c.record, backHa: c.his, lessDinars: Math.round((c.his - c.record) * rate) }
  return { kind: 'none' }
}

/** A field he drew over a neighbour's: neither counts until the paying agency checks. */
export function meanwhileAdded(s: Scenario, areaHa: number): Meanwhile {
  const rate = s.measures.find((m) => m.id === 'plant_production')?.rateDinars ?? 0
  return { kind: 'left_out', ha: areaHa, moreDinars: Math.round(areaHa * rate) }
}

