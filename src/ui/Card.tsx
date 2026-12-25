import type { ReactNode } from 'react'
import { cn } from '../lib/utils'
import { Card as Base } from './shadcn/card'
import { useDensity } from './Density'

interface Props {
  id?: string
  title: string
  headingLevel?: 2 | 3
  /** Low: a supporting block, its title at body size (the estimate is never the hero). */
  emphasis?: 'normal' | 'low'
  children: ReactNode
}

export function Card({ id, title, headingLevel = 3, emphasis = 'normal', children }: Props) {
  const H = `h${headingLevel}` as const
  const headingId = id ? `${id}-title` : undefined
  const compact = useDensity() === 'compact'
  return (
    <section id={id} tabIndex={-1} aria-labelledby={headingId} className="scroll-mt-40">
      <Base className={cn('gap-[var(--gap-heading)] p-[var(--panel-pad)]', compact && 'p-4 rounded-xl')}>
        <div className="flex flex-wrap items-center justify-between gap-[var(--gap-inline)]">
          <H id={headingId} className={cn(emphasis === 'low' ? 'text-base' : 'text-lg')}>{title}</H>
        </div>
        <div className="flex flex-col gap-[var(--gap-list)]">{children}</div>
      </Base>
    </section>
  )
}
