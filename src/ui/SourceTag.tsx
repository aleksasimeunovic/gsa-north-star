import type { Source } from '../logic/farm'
import { cn } from '../lib/utils'
import { Icon } from './Icon'

const ICON = { records: 'todo', confirmed: 'complete', checking: 'waiting', fix: 'error' } as const
const TONE: Record<Source | 'fix', string> = { fix: 'text-error font-medium', records: 'text-muted-foreground [&_svg]:text-warning', confirmed: 'text-success font-medium', checking: 'text-warning-text' }

/** Where a fact stands: text plus an icon shape, never colour alone. */
export function SourceTag({ source, children }: { source: Source | 'fix'; children: string }) {
  return (
    <span className={cn('inline-flex items-center gap-[var(--gap-snug)] text-xs', TONE[source])}>
      <Icon name={ICON[source]} size="sm" /> {children}
    </span>
  )
}
