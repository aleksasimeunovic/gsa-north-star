import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Button as Base } from './shadcn/button'
import { useDensity } from './Density'

type Variant = 'primary' | 'secondary' | 'link' | 'choice' | 'prototype' | 'ghost' | 'danger' | 'destructive'
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  /** small: an action inside a card, a list or a panel, next to what it acts on. Never the screen's way forward. */
  size?: 'default' | 'small'
}

// Semantic variants mapped onto shadcn's. Density decides the size; small is one step under it.
const MAP = { primary: 'default', secondary: 'outline', link: 'link', choice: 'outline', prototype: 'prototype', ghost: 'ghost', danger: 'danger', destructive: 'destructive' } as const

export const Button = forwardRef<HTMLButtonElement, Props>(function Button({ variant = 'secondary', size: asked = 'default', type = 'button', className, ...rest }, ref) {
  const compact = useDensity() === 'compact'
  const size = variant === 'link' ? 'inline' : asked === 'small' ? 'small' : compact ? 'sm' : 'default'
  return (
    <Base
      ref={ref}
      type={type}
      variant={MAP[variant]}
      size={size}
      data-variant={variant}
      className={[variant === 'choice' ? 'justify-start text-left font-medium' : '', className].filter(Boolean).join(' ')}
      {...rest}
    />
  )
})
