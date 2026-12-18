import { useEffect, useRef, useState } from 'react'
import { proto } from '../copy/en'
import { MOMENTS } from '../logic/moments'
import type { Role } from '../state/actions'
import { jumpTo, protoInUrl, type RecordingPrefs } from '../state/recording'
import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { Icon } from '../ui/Icon'
import { Drawer } from '../ui/Drawer'
import { Stack } from '../ui/Layout'
import { RadioGroup } from '../ui/RadioGroup'

interface Props {
  role: Role
  onRole: (role: Role) => void
  onReset: () => void
  prefs: RecordingPrefs
  setPrefs: (p: Partial<RecordingPrefs>) => void
}

/**
 * Aleksa's controls, not part of the product: hidden unless `?proto` is in the address. Shift + Alt + P, or a
 * two-second press on the wordmark, opens the panel: persona, a fresh start, and for recording the case study's
 * clips, a jump to each moment, the frame size and taps drawn on screen.
 */
export function PrototypeControls({ role, onRole, onReset, prefs, setPrefs }: Props) {
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const toggle = () => setOpen((o) => !o)
    const key = (e: KeyboardEvent) => {
      if (e.shiftKey && e.altKey && e.code === 'KeyP') {
        e.preventDefault()
        toggle()
      }
    }
    window.addEventListener('keydown', key)
    window.addEventListener('gsa-proto', toggle)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('gsa-proto', toggle)
    }
  }, [])

  return (
    <>
      {protoInUrl && (
        <div className="prototype-launcher">
          <Button ref={opener} variant="prototype" aria-label={proto.open} aria-expanded={open} aria-haspopup="dialog" aria-keyshortcuts="Shift+Alt+P" onClick={() => setOpen(!open)}>
            <Icon name="prototype" size="sm" className="prototype-icon" />
            <span className="prototype-label">{proto.open}</span>
          </Button>
        </div>
      )}
      <Drawer open={open} title={proto.title} variant="prototype" onClose={() => setOpen(false)} returnFocusTo={opener}>
        <Stack gap="md">
          <RadioGroup<Role>
            legend={proto.signInAs}
            value={role}
            options={[
              { value: 'farmer', label: proto.milan },
              { value: 'advisor', label: proto.jelena },
            ]}
            onChange={onRole}
          />
          <div>
            <Button onClick={onReset}>{proto.reset}</Button>
          </div>
          <section aria-labelledby="proto-jump">
            <h3 id="proto-jump">{proto.jump}</h3>
            <div className="proto-moments">
              {MOMENTS.map((id) => (
                <Button key={id} onClick={() => jumpTo(id)}>{proto.moments[id]}</Button>
              ))}
            </div>
          </section>
          <RadioGroup<RecordingPrefs['size']>
            legend={proto.size}
            value={prefs.size}
            options={[
              { value: 'window', label: proto.sizes.window },
              { value: 'phone', label: proto.sizes.phone },
              { value: 'desk', label: proto.sizes.desk },
            ]}
            onChange={(size) => setPrefs({ size })}
          />
          <RadioGroup<RecordingPrefs['amounts']>
            legend={proto.amounts}
            value={prefs.amounts}
            options={[
              { value: 'eur', label: proto.currencies.eur },
              { value: 'rsd', label: proto.currencies.rsd },
            ]}
            onChange={(amounts) => setPrefs({ amounts })}
          />
          <Checkbox label={proto.taps} checked={prefs.taps} onChange={(taps) => setPrefs({ taps })} />
        </Stack>
      </Drawer>
    </>
  )
}
