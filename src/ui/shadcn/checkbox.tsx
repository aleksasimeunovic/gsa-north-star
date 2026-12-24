import * as React from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import { Check, X } from 'lucide-react'
import { cn } from '../../lib/utils'

// shadcn/ui Checkbox (MIT), a little larger for comfortable density.
// mark 'x': ticked, but something is wrong with it, so the box says so too.
export function Checkbox({ className, mark = 'check', ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root> & { mark?: 'check' | 'x' }) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'peer size-5 shrink-0 rounded-[5px] border-[1.5px] border-control-border bg-card shadow-xs transition-shadow outline-none cursor-pointer focus-visible:ring-[3px] focus-visible:ring-ring/40 data-[state=checked]:bg-foreground data-[state=checked]:text-card data-[state=checked]:border-foreground aria-invalid:border-error aria-invalid:ring-[3px] aria-invalid:ring-error/20',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
        {mark === 'x' ? <X className="size-3.5" strokeWidth={3} /> : <Check className="size-3.5" strokeWidth={3} />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}
