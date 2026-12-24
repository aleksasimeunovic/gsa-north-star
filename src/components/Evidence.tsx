import { evidence as copy, formatDate, formatDateYear } from '../copy/en'
import type { TaskId } from '../logic/application'
import { evidenceFor, type Evidence as Ev } from '../logic/opening'
import { EvidenceTag } from '../ui/EvidenceTag'
import { useApp } from './AppContext'

/** "On record · land registry, 12 February". A date from another year says which. */
export function evidenceText(e: Ev) {
  const thisYear = e.on?.startsWith('2026')
  return copy[e.kind](copy.source[e.source], e.on && (thisYear ? formatDate(e.on) : formatDateYear(e.on)))
}

/** Where this question comes from, on its card, its map panel and Jelena's case. */
export function Evidence({ id }: { id: TaskId }) {
  const { derived } = useApp()
  const e = evidenceFor(derived.base, id)
  return e && <EvidenceTag kind={e.kind}>{evidenceText(e)}</EvidenceTag>
}
