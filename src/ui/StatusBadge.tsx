import type { ReactNode } from 'react'
import type { Mark } from '../logic/severity'
import { en } from '../copy/en'
import { cn } from '../lib/utils'
import { Badge } from './shadcn/badge'
import { Icon, type IconName } from './Icon'

// Four states, each its own shape: an orange warning sign to check, a red cross to fix, a calm clock while someone else
// checks, a green tick when done.
export const MARK_ICON: Record<Mark, IconName> = { done: 'complete', todo: 'todo', waiting: 'waiting', error: 'error' }
const TONE = { done: 'success', todo: 'todo', waiting: 'waiting', error: 'error' } as const
const ICON_TONE: Record<Mark, string> = { done: 'text-success', todo: 'text-warning', waiting: 'text-warning-text', error: 'text-error' }

// Text plus icon shape, never colour alone. iconOnly keeps the text for screen readers and as a tooltip.
// `children`: the same state with its count, "3 to check".
export function StatusBadge({ mark, iconOnly, children }: { mark: Mark; iconOnly?: boolean; children?: ReactNode }) {
  if (iconOnly) {
    return (
      <span className={cn('inline-flex shrink-0', ICON_TONE[mark])} title={en.mark[mark]}>
        <Icon name={MARK_ICON[mark]} />
        <span className="sr-only">{en.mark[mark]}</span>
      </span>
    )
  }
  return (
    <Badge variant={TONE[mark]}>
      <Icon name={MARK_ICON[mark]} size="sm" /> {children ?? en.mark[mark]}
    </Badge>
  )
}
