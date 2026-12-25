import { forwardRef } from 'react'
import { en, tasks } from '../copy/en'
import type { Report } from '../logic/readiness'
import { Icon } from '../ui/Icon'
import { useApp } from './AppContext'

/**
 * Answers "Can I submit?" on every screen, in one pill: the verdict, then what to fix, or with nothing wrong, to check;
 * once he can submit, what he may look at and what others have. It opens the drawer with all of it.
 */
export const ReadinessBar = forwardRef<HTMLButtonElement, { onOpen: () => void; expanded: boolean; next?: string | null }>(function ReadinessBar({ onOpen, expanded }, ref) {
  const { derived } = useApp()
  const r = derived.report
  if (r.verdict === 'submitted') return <div className="readiness" aria-live="polite" />
  const tone = readinessTone(r)
  const text = readinessCount(r)
  return (
    <div className="readiness" data-tone={tone} aria-live="polite" aria-atomic="true">
      <button ref={ref} type="button" className="readiness-link" aria-haspopup="dialog" aria-expanded={expanded} onClick={onOpen}>
        <Icon name={tone === 'warning' ? 'todo' : tone} />
        {/* Keyed by its words, so a new count arrives in place with a short transition (none under reduced motion). */}
        <span className="readiness-text" key={text}>{text}</span>
      </button>
    </div>
  )
})

export const readinessTone = (r: Report) => (r.errors.length ? 'error' : r.verdict === 'ready' ? 'complete' : 'warning')

/** The next thing to do, said as an action. */
export function nextActionLabel(id: string, items: { id: string; detail: string }[]) {
  const detail = items.find((i) => i.id === id)?.detail
  if (detail === 'receipts_unreadable') return tasks.unreadable.action
  if (detail === 'receipts_missing') return tasks.receiptsMissingTitle
  return tasks.action[id] ?? tasks.title[id]
}

/** One number while he can't submit: what is wrong, and only once nothing is, what is left to check. Then what is still open. */
export function readinessDetail(r: Report): string | null {
  const h = en.readiness.headline
  if (r.verdict === 'renewal') return h.renew
  const parts =
    r.verdict === 'ready'
      ? [r.look.length && h.look(r.look.length), r.waiting.length && h.waiting(r.waiting.length)]
      : [r.errors.length ? h.fix(r.errors.length) : r.todo.length && h.todo(r.todo.length)]
  return parts.filter(Boolean).join(', ') || null
}

/** The verdict and what matters most, the same in the bar, the drawer's title and Jelena's switcher. */
export function readinessCount(r: Report) {
  const h = en.readiness.headline
  if (r.verdict === 'submitted') return h.submitted
  const verdict = r.verdict === 'ready' ? h.ready : h.notReady
  const detail = readinessDetail(r)
  return detail ? `${verdict} · ${detail}` : verdict
}
