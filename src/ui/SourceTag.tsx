import type { Source } from '../logic/farm'
import { cn } from '../lib/utils'
import { Icon } from './Icon'

const ICON = { records: 'todo', confirmed: 'complete', checking: 'waiting', fix: 'error' } as const
const TONE: Record<Source | 'fix', string> = { fix: 'text-error', records: 'text-warning', confirmed: 'text-success', checking: 'text-warning-text' }

/** Where a fact stands: its own shape as well as its colour, the words on hover and for a screen reader. */
export function SourceTag({ source, children }: { source: Source | 'fix'; children: string }) {
  return (
    <span className={cn('inline-flex shrink-0', TONE[source])} title={children}>
      <Icon name={ICON[source]} />
      <span className="sr-only">{children}</span>
    </span>
  )
}
