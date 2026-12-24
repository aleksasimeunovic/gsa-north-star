import { useEffect, useId, useRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '../lib/utils'
import { Input, Textarea } from './shadcn/input'
import { Label } from './shadcn/label'
import { Icon } from './Icon'

interface Common {
  label: string
  hint?: string
  /** An example of a good answer, shown in the empty field. */
  example?: string
  error?: string
  /** What the number counts, said after it: kg, cattle. */
  unit?: string
  /** short: a few digits. long: a whole account number. Text fields take the full width. */
  width?: 'short' | 'long'
  /** false where the error appears because he moved on: focus stays where he went. */
  focusOnError?: boolean
}

type InputProps = Common & InputHTMLAttributes<HTMLInputElement> & { multiline?: false }
type TextareaProps = Common & TextareaHTMLAttributes<HTMLTextAreaElement> & { multiline: true }

export function Field(props: InputProps | TextareaProps) {
  const id = useId()
  const { label, hint, error } = props
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  // When an error appears, focus goes to the field, so he can fix it straight away.
  const wrap = useRef<HTMLDivElement>(null)
  const focusOnError = props.focusOnError ?? true
  useEffect(() => {
    if (error && focusOnError) wrap.current?.querySelector<HTMLElement>('input, textarea')?.focus()
  }, [error, focusOnError])
  return (
    <div ref={wrap} className="flex flex-col gap-[var(--gap-label)]">
      <Label htmlFor={id} className="text-base">{label}</Label>
      {hint && <span id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</span>}
      {error && (
        <span id={`${id}-error`} className="flex items-center gap-[var(--gap-inline)] text-sm font-medium text-destructive" role="alert">
          <Icon name="error" size="sm" />
          {error}
        </span>
      )}
      {props.multiline ? (
        <Textarea {...strip(props)} placeholder={props.example} id={id} aria-describedby={describedBy} aria-invalid={!!error || undefined} />
      ) : (
        <span className={cn('relative', props.unit && 'w-full max-w-48')}>
        <Input
          {...strip(props)}
          placeholder={props.example}
          id={id}
          aria-describedby={describedBy}
          aria-invalid={!!error || undefined}
          className={cn((props.width ?? (props.inputMode === 'numeric' ? 'short' : undefined)) === 'short' && 'max-w-48', props.width === 'long' && 'max-w-sm', props.unit && 'pr-20')}
        />
          {props.unit && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">{props.unit}</span>}
        </span>
      )}
    </div>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function strip({ label: _l, hint: _h, example: _x, error: _e, multiline: _m, width: _w, focusOnError: _f, unit: _u, ...rest }: any) {
  return rest
}
