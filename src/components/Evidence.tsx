import { evidence as copy, formatDate, formatDateYear } from '../copy/en'
import type { Evidence as Ev } from '../logic/opening'

/** On Jelena's desk: "On record · land registry, 12 February". A date from another year says which. */
export function evidenceText(e: Ev) {
  const thisYear = e.on?.startsWith('2026')
  return copy[e.kind](copy.source[e.source], e.on && (thisYear ? formatDate(e.on) : formatDateYear(e.on)))
}
