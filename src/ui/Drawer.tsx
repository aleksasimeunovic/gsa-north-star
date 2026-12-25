import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { en } from '../copy/en'
import { cn } from '../lib/utils'
import { Button } from './Button'
import { Icon } from './Icon'
import { useDialogOpen } from './useDialogOpen'

interface Props {
  open: boolean
  title: string
  onClose: () => void
  returnFocusTo: RefObject<HTMLElement>
  children: ReactNode
  /** What he can do about what he reads: always in view at the bottom. On a phone the sheet is then only as tall as it needs. */
  actions?: ReactNode
  /** prototype: clearly outside GSA. */
  variant?: 'default' | 'prototype'
}

// A sheet from the right, the full height of the window, over a dark veil that keeps the eye on it; a tap on
// the veil closes it. No focus trap. Esc closes and focus returns to the opener. Rendered at the end of the
// page, so a blurred header it opens from can't clip it.
export function Drawer({ open, title, onClose, returnFocusTo, children, actions, variant = 'default' }: Props) {
  const titleId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const wasOpen = useRef(false)
  useDialogOpen(open && variant === 'default')

  useEffect(() => {
    if (open) headingRef.current?.focus()
    else if (wasOpen.current) returnFocusTo.current?.focus()
    wasOpen.current = open
  }, [open, returnFocusTo])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <>
    {variant === 'default' && <div className="drawer-scrim" aria-hidden="true" onClick={onClose} />}
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      className={cn(
        'fixed inset-y-0 right-0 z-40 flex w-[min(440px,100vw)] flex-col gap-[var(--gap-group)] overflow-y-auto border-l bg-popover px-6 pb-32 shadow-2xl',
        // A full-height sheet starts under a phone's camera cutout too; one that rises from the bottom never reaches it.
        actions ? 'max-sm:[--drawer-safe:0px]' : '[--drawer-safe:var(--safe-top)]',
        actions && 'pb-0 max-sm:top-auto max-sm:max-h-[90dvh] max-sm:rounded-t-2xl max-sm:border-l-0',
        variant === 'prototype' && 'border-l-2 border-dashed border-meta',
      )}
    >
      <div className="sticky top-0 z-10 -mx-6 flex items-center justify-between gap-[var(--gap-inline)] border-b bg-popover px-6 pt-[calc(var(--space-4)+var(--drawer-safe,0px))] pb-4">
        <h2 id={titleId} ref={headingRef} tabIndex={-1} className="text-xl">{title}</h2>
        <Button variant="ghost" onClick={onClose} aria-label={en.close}>
          <Icon name="close" />
        </Button>
      </div>
      {children}
      {actions && <div className="sticky bottom-0 z-10 -mx-6 mt-auto flex flex-wrap gap-[var(--gap-inline)] border-t bg-popover px-6 py-4 max-sm:flex-col max-sm:[&>*]:w-full">{actions}</div>}
    </section>
    </>,
    document.body,
  )
}
