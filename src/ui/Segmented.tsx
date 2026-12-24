import { useId } from 'react'

/** Two or three choices side by side, one on at a time. */
export function Segmented<T extends string>({ label, hideLabel, options, value, onChange }: { label: string; hideLabel?: boolean; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className="segmented-wrap">
      <p id={id} className={hideLabel ? 'sr-only' : 'segmented-label'}>{label}</p>
      <div className="segmented">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
