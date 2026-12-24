import type { AdvisorLogEntry } from '../state/actions'
import type { EvidenceSource } from '../logic/opening'
import type { CaseKind, Office } from './scenarios'

/**
 * SEED DATA, NOT RESEARCH. Every farmer, number and date in this file is invented (Aleksa asked for a full queue in
 * round 31, so Jelena's desk can be seen at work). Only Milan's case is real in the prototype: it comes from his
 * own application, in MILAN_CASE. Each case's state is worked out from its `log`, by the same rule as Milan's.
 */
export interface SeedCase {
  id: string
  farmer: string
  kind: CaseKind
  owner: Office
  sentAt: string
  note: string
  blocksSubmission: boolean
  evidence: { source: EvidenceSource; on?: string }
  /** What the record says, and what the farmer says. */
  record: string
  says: string
  log: AdvisorLogEntry[]
}

const at = (day: string, time = '09:00') => `2026-04-${day}T${time}:00Z`

export const SEED_CASES: SeedCase[] = [
  {
    id: 'seed_receipt',
    farmer: 'Ljubica Ilić',
    kind: 'unreadable_receipt',
    owner: 'paying_agency',
    sentAt: at('23', '08:10'),
    note: 'The shop printed it badly and I have no other copy.',
    blocksSubmission: true,
    evidence: { source: 'documents', on: '2026-04-22' },
    record: 'Seed receipt.jpg, the amount is missing',
    says: '24,600 dinars for maize seed',
    log: [],
  },
  {
    id: 'seed_bank',
    farmer: 'Dragan Petrović',
    kind: 'bank_account',
    owner: 'farm_register',
    sentAt: at('27', '14:35'),
    note: 'My new account is with a different bank, so nobody told GSA.',
    blocksSubmission: false,
    evidence: { source: 'bank', on: '2026-04-02' },
    record: 'Account ending 38-02, closed',
    says: 'Account ending 71-15',
    log: [],
  },
  {
    id: 'seed_overlap',
    farmer: 'Zoran Marković',
    kind: 'neighbour_overlap',
    owner: 'paying_agency',
    sentAt: at('21', '10:20'),
    note: '',
    blocksSubmission: false,
    evidence: { source: 'land_map', on: '2026-03-16' },
    record: '0.18 ha declared by two farmers',
    says: 'Rented until 2028',
    log: [{ caseId: 'seed_overlap', act: 'asked_farmer', at: at('24', '11:05') }],
  },
  {
    id: 'seed_herd',
    farmer: 'Radoje Nikolić',
    kind: 'herd_count',
    owner: 'animal_registry',
    sentAt: at('16', '07:50'),
    note: 'Three were sold at the market in March.',
    blocksSubmission: false,
    evidence: { source: 'animal_registry' },
    record: '27 cattle',
    says: '24 cattle',
    log: [{ caseId: 'seed_herd', act: 'referred', at: at('18', '09:40') }],
  },
  {
    id: 'seed_bought',
    farmer: 'Vesna Todorović',
    kind: 'ownership',
    owner: 'land_registry',
    sentAt: at('20', '12:15'),
    note: 'Bought in autumn, I have the contract.',
    blocksSubmission: false,
    evidence: { source: 'land_registry', on: '2025-10-08' },
    record: '1.10 ha in the name of the seller',
    says: 'Bought in October 2025',
    log: [
      { caseId: 'seed_bought', act: 'asked_farmer', at: at('20', '13:00') },
      { caseId: 'seed_bought', act: 'farmer_replied', at: at('21', '18:25'), note: 'Sale contract.jpg' },
      { caseId: 'seed_bought', act: 'referred', at: at('22', '08:30') },
    ],
  },
  {
    id: 'seed_herd_done',
    farmer: 'Goran Pavlović',
    kind: 'herd_count',
    owner: 'animal_registry',
    sentAt: at('13', '09:30'),
    note: 'Two calves are missing from the registry.',
    blocksSubmission: false,
    evidence: { source: 'animal_registry' },
    record: '16 cattle',
    says: '18 cattle',
    log: [
      { caseId: 'seed_herd_done', act: 'referred', at: at('14', '10:00') },
      { caseId: 'seed_herd_done', act: 'owner_decided', at: at('23', '15:10'), outcome: 'changed' },
    ],
  },
  {
    id: 'seed_overlap_done',
    farmer: 'Stana Jovanović',
    kind: 'neighbour_overlap',
    owner: 'paying_agency',
    sentAt: at('11', '16:40'),
    note: 'The fence has always been there.',
    blocksSubmission: false,
    evidence: { source: 'land_map', on: '2026-03-16' },
    record: '0.07 ha declared by two farmers',
    says: 'Mine up to the fence',
    log: [
      { caseId: 'seed_overlap_done', act: 'referred', at: at('13', '09:15') },
      { caseId: 'seed_overlap_done', act: 'owner_decided', at: at('24', '12:00'), outcome: 'kept' },
    ],
  },
]
