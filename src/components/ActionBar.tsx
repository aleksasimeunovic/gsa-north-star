import { useRef, useState, type ReactNode } from 'react'
import { bar } from '../copy/en'
import type { TaskId } from '../logic/application'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { StickyBar } from '../ui/StickyBar'
import { ReadinessBar } from './ReadinessBar'
import { SaveStatus } from './SaveStatus'
import { ReadinessDrawer } from './ReadinessDrawer'
import { useFromSummary } from './fromSummary'

interface Step {
  label: ReactNode
  onClick: () => void
  disabled?: boolean
}

/**
 * Always at the bottom: Back, where he stands (opens everything that's left), and the way forward.
 * Forward is the primary action only when nothing in the open task is waiting for his answer.
 */
export function ActionBar({ back: backStep, forward, forwardIsPrimary, onPick, next, summary }: { back?: Step; forward?: Step; forwardIsPrimary: boolean; onPick: (id: TaskId) => void; next?: TaskId | null; summary?: () => void }) {
  const [open, setOpen] = useState(false)
  // Sent here from the Summary: the way back is straight to it, in Back's place.
  const fromSummary = useFromSummary()
  const toSummary = !!(fromSummary && summary)
  const back = toSummary ? { label: bar.toSummary, onClick: summary! } : backStep
  const opener = useRef<HTMLButtonElement>(null)
  return (
    <>
      <StickyBar
        label={bar.label}
        start={back && <Button onClick={back.onClick} className={forward && !toSummary ? 'bar-back' : undefined}><Icon name="back" size="sm" /><span className="bar-back-label">{back.label}</span></Button>}
        middle={<ReadinessBar ref={opener} expanded={open} onOpen={() => setOpen(true)} next={next} />}
        status={<SaveStatus />}
        end={forward && <Button variant={forwardIsPrimary ? 'primary' : 'secondary'} onClick={forward.onClick} disabled={forward.disabled}>{forward.label}<Icon name="forward" size="sm" /></Button>}
      />
      <ReadinessDrawer
        open={open}
        onClose={() => setOpen(false)}
        returnFocusTo={opener}
        onPick={(id) => {
          setOpen(false)
          onPick(id)
        }}
      />
    </>
  )
}
