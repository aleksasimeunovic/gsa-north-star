import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

// shadcn/ui Button (MIT), as a pill. Two heights: the density's control height, and small inside cards, lists and panels.
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-[var(--gap-inline)] whitespace-normal text-center rounded-[22px] text-sm font-medium transition-[color,background-color,border-color,box-shadow,scale] duration-150 enabled:active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:border-ring",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground enabled:hover:bg-primary-hover',
        outline: 'border border-control-border bg-card enabled:hover:bg-hover',
        secondary: 'bg-secondary text-secondary-foreground enabled:hover:bg-border',
        ghost: 'enabled:hover:bg-hover',
        link: 'text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground justify-start text-left px-1',
        danger: 'border border-error/40 bg-card text-error enabled:hover:bg-error-surface enabled:hover:border-error',
        destructive: 'bg-error text-[var(--on-inverse)] enabled:hover:brightness-90',
        prototype: 'border border-dashed border-meta bg-meta-surface text-meta',
      },
      size: {
        default: 'h-[var(--control-h)] px-5 text-[0.9375rem] whitespace-nowrap',
        sm: 'h-[var(--control-h)] px-3 whitespace-nowrap',
        small: 'h-[var(--control-h-sm)] px-4 whitespace-nowrap',
        icon: 'size-11',
        inline: 'min-h-0 p-0',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export const Button = React.forwardRef<HTMLButtonElement, React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }>(
  function Button({ className, variant, size, asChild = false, ...props }, ref) {
    const Comp = asChild ? Slot : 'button'
    return <Comp ref={ref} data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
  },
)
