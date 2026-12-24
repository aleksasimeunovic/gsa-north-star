import { useEffect, useRef, useState } from 'react'
import { map as copy } from '../../copy/en'
import type { MapRole } from '../../ui/mapStyles'
import { Icon } from '../../ui/Icon'
import type { FarmMap } from './olFarm'

type Entry = keyof typeof copy.key.items
const ENTRY: Partial<Record<MapRole, Entry>> = {
  field: 'field',
  faint: 'field',
  lit: 'field',
  split: 'field',
  flag: 'suggested',
  proposed: 'suggested',
  spot: 'draft',
  editing: 'draft',
  draft: 'draft',
  strip: 'question',
  overlap: 'question',
  land: 'land',
  neighbour: 'neighbour',
  guide: 'guide',
  error: 'error',
}
const ORDER: Entry[] = ['field', 'suggested', 'draft', 'question', 'land', 'neighbour', 'guide', 'error']

/** What the lines and colours mean, on request, and only the ones on this map right now. */
export function MapKey({ fm }: { fm: FarmMap | null }) {
  const [shown, setShown] = useState<Entry[] | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!shown) return
    const close = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setShown(null)
      button.current?.focus()
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [shown])
  const toggle = () => {
    if (shown || !fm) return setShown(null)
    const on = new Set([...fm.roles()].map((r) => ENTRY[r]))
    setShown(ORDER.filter((e) => on.has(e)))
  }
  return (
    <div className="map-key-anchor">
      <button ref={button} type="button" className="map-tool" aria-label={copy.key.title} title={copy.key.title} aria-expanded={!!shown} onClick={toggle}>
        <Icon name="info" size="sm" />
      </button>
      {shown && (
        <ul className="map-key" aria-label={copy.key.title}>
          {shown.map((e) => (
            <li key={e}>
              <span className="map-key-mark" data-mark={e} aria-hidden="true" />
              {copy.key.items[e]}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
