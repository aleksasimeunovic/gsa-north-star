import type { Scenario } from '../data/scenarios'
import { allTasks, type ApplicationList, type TaskId } from './application'
import type { Mark } from './severity'

/**
 * Where a question comes from. `record`: an official record or a file, with its date: a fact.
 * `suspect`: the satellite photo, which only ever suggests that something may have changed.
 */
export type EvidenceSource = 'bank' | 'animal_registry' | 'land_map' | 'land_registry' | 'photo' | 'documents'
export interface Evidence {
  kind: 'record' | 'suspect'
  source: EvidenceSource
  on?: string
}

export function evidenceFor(s: Scenario, id: TaskId): Evidence | null {
  const signal = (field: string) => s.fields.find((f) => f.id === field)?.signal
  if (id === 'bank' && s.generalData.account) return { kind: 'record', source: 'bank', on: s.generalData.account.closedOn }
  // The registry has a headcount only, with no date of its own.
  if (id === 'herd' || id === 'pigs' || id === 'calvings') return { kind: 'record', source: 'animal_registry' }
  if (id === 'field_river') return { kind: 'suspect', source: 'photo', on: s.photoTaken }
  if (id === 'field_road') {
    const road = signal('road')
    return road?.kind === 'road_strip' ? { kind: 'record', source: 'land_map', on: road.seen } : null
  }
  if (id === 'field_bought' && s.bought) return { kind: 'record', source: 'land_registry', on: s.bought.on }
  if (s.inherited && id === `field_${s.inherited.fieldId}`) return { kind: 'record', source: 'land_registry', on: s.inherited.recordDate }
  if (id === 'receipts') {
    const doc = s.documents.find((d) => d.unreadable)
    return doc ? { kind: 'record', source: 'documents', on: doc.files.find((f) => f.name === doc.unreadable)?.date } : null
  }
  return null
}

/** One row of the opening screen: what GSA asks about this year, and where it stands. */
export interface Ask {
  id: TaskId
  tasks: TaskId[]
  /** The question it opens: the first one still waiting for him, or the first of them. */
  open: TaskId
  mark: Mark
  evidence: Evidence | null
}

const RANK: Record<Mark, number> = { error: 0, todo: 1, waiting: 2, done: 3 }

/** Every task he has to answer or fix this year: not a field he added himself, nor a record he asked to be checked. */
const asksHim = (id: TaskId) => id !== 'calvings' && id !== 'details' && !id.startsWith('added_')

/**
 * What this year asks of him, in the application's own order: every task the bar counts, so the headline and the
 * bar never disagree. Cattle and pigs are one row to him, his animals, and the row says it holds two questions.
 */
export function yearsAsks(s: Scenario, list: ApplicationList): Ask[] {
  const order = list.steps.flatMap((st) => st.tasks.map((t) => t.id))
  const all = allTasks(list)
  const groups: TaskId[][] = []
  for (const id of order) {
    if (!asksHim(id)) continue
    const animals = groups.find((g) => g[0] === 'herd' || g[0] === 'pigs')
    if ((id === 'herd' || id === 'pigs') && animals) animals.push(id)
    else groups.push([id])
  }
  return groups.map((ids) => {
    const tasks = ids.map((id) => all.find((t) => t.id === id)!)
    const worst = [...tasks].sort((a, b) => RANK[a.mark] - RANK[b.mark])[0]
    return { id: ids[0], tasks: ids, open: tasks.find((t) => t.status === 'action_required')?.id ?? ids[0], mark: worst.mark, evidence: evidenceFor(s, ids[0]) }
  })
}

/** How many things that is, and how many he has dealt with: counted by question, the way the bar counts them. */
export function askedOf(list: ApplicationList) {
  const asked = allTasks(list).filter((t) => asksHim(t.id))
  return { n: asked.length, answered: asked.filter((t) => t.status !== 'action_required').length }
}

/** What this year asks nothing about: his fields nothing changed on. */
export const unchangedFields = (s: Scenario) => s.fields.filter((f) => !f.signal && s.inherited?.fieldId !== f.id)
