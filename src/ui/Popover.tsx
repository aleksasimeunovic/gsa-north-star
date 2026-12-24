import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

/**
 * A small panel under the button that opens it. Esc, a tap outside or `close()` puts it away and focus goes back
 * to the button. `trigger` is what the button shows; `label` names it where that isn't words.
 */
export function Popover({ trigger, label, className, align = 'end', children }: { trigger: ReactNode; label: string; className?: string; align?: 'start' | 'end'; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()
  const close = () => {
    setOpen(false)
    button.current?.focus()
  }
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])
  return (
    <div className="popover-wrap" ref={wrap}>
      <button ref={button} type="button" className={className} aria-label={label} aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        {trigger}
      </button>
      {open && (
        <div id={id} className="popover" data-align={align} role="group" aria-label={label}>
          {children(close)}
        </div>
      )}
    </div>
  )
}
