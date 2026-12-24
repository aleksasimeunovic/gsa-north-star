import { Icon } from './Icon'

export interface TrackStop {
  label: string
  state: 'done' | 'now' | 'later'
}

/** Everyone a problem passes through, with whose turn it is now, and one line that says it in words. */
export function Track({ stops, line, compact }: { stops: TrackStop[]; line?: string; compact?: boolean }) {
  return (
    <span className="track" data-compact={compact || undefined}>
      <span className="track-stops" role="list">
        {stops.map((s) => (
          <span key={s.label} role="listitem" className="track-stop" data-state={s.state} aria-current={s.state === 'now' ? 'step' : undefined}>
            <span className="track-dot" aria-hidden="true">{s.state === 'done' && <Icon name="check" size="sm" />}</span>
            {s.label}
          </span>
        ))}
      </span>
      {line && <span className="track-line">{line}</span>}
    </span>
  )
}
