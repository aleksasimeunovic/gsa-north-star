import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { map as copy } from '../copy/en'
import { usePhone } from './usePhone'

/**
 * A large map with the question built in: the map fills the space between the stepper and the action bar,
 * and the panel beside it (below it on a phone) holds what he reads and answers. The panel scrolls on its
 * own, and anything marked `stage-action` stays pinned at its bottom, so the answer is always in view.
 */
/**
 * `answering`: a phone keeps the map shorter while the panel asks a question, so the answer is in view.
 * `working`: while he draws or edits, a phone gives the map most of the screen. The panel becomes a sheet at the
 * bottom that he can open (`opened`: it has news for him), and its action moves to the bottom bar, always in reach.
 */
export function MapStage({ map, children, label, working, answering, opened }: { map: ReactNode; children: ReactNode; label: string; working?: boolean; answering?: boolean; opened?: boolean }) {
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(!!opened), [working, opened])
  return (
    <WorkingContext.Provider value={!!working}>
      <div className="map-stage" data-working={working || undefined} data-answering={answering || undefined} data-sheet={open ? 'open' : undefined}>
        <div className="map-stage-map">{map}</div>
        <section className="map-stage-panel" aria-label={label}>
          {working && (
            <button type="button" className="sheet-handle" aria-expanded={open} aria-label={open ? copy.sheetLess : copy.sheetMore} onClick={() => setOpen(!open)}>
              <span aria-hidden="true" />
            </button>
          )}
          {children}
        </section>
      </div>
    </WorkingContext.Provider>
  )
}

const WorkingContext = createContext(false)
/** Where the bottom bar takes the action while he works on a map with his thumb. */
export const BAR_SLOT = 'bar-action'

/**
 * What the panel's question is for: pinned to the bottom of the panel or card it sits in. `inPanel`: several
 * answers stay under their question on a phone too, where the bar would have no room for them.
 */
export function StageAction({ children, inPanel }: { children: ReactNode; inPanel?: boolean }) {
  const phone = usePhone()
  const working = useContext(WorkingContext)
  const inBar = phone && working && !inPanel
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => setSlot(inBar ? document.getElementById(BAR_SLOT) : null), [inBar])
  if (inBar) return slot ? createPortal(children, slot) : null
  return <div className="stage-action">{children}</div>
}

/**
 * The panel's heading and the line under it, one group: the panel's groups stand a section apart, and a
 * heading sits close to the text it introduces.
 */
export function PanelHead({ id, title, children }: { id: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="panel-head split-head">
      <h2 id={id} tabIndex={-1}>{title}</h2>
      {children}
    </header>
  )
}
