import { useEffect, useRef, useState } from 'react'
import { proto } from '../copy/en'
import { MOMENTS } from '../logic/moments'
import type { Role } from '../state/actions'
import { jumpTo, loadPrefs, savePrefs, type RecordingPrefs } from '../state/recording'
import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { Icon } from '../ui/Icon'
import { Drawer } from '../ui/Drawer'
import { Stack } from '../ui/Layout'
import { RadioGroup } from '../ui/RadioGroup'
import { useApp } from './AppContext'
import { TapTrail } from './TapTrail'

/**
 * Only what a reviewer needs: whose eyes to see it through and a fresh start; and for recording the case
 * study's clips, a jump to each moment, taps drawn on screen and a frame without this launcher.
 */
export function PrototypeControls() {
  const { state, dispatch, go } = useApp()
  const [open, setOpen] = useState(false)
  const [prefs, setPrefs] = useState<RecordingPrefs>(loadPrefs)
  const opener = useRef<HTMLButtonElement>(null)
  const set = (p: Partial<RecordingPrefs>) =>
    setPrefs((was) => {
      const next = { ...was, ...p }
      savePrefs(next)
      return next
    })

  useEffect(() => {
    document.documentElement.toggleAttribute('data-clean', prefs.clean)
  }, [prefs.clean])
  // With the launcher hidden, the drawer still opens from the keyboard.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.shiftKey && e.altKey && e.code === 'KeyP') {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  return (
    <>
      {prefs.taps && <TapTrail />}
      <div className="prototype-launcher">
        <Button ref={opener} variant="prototype" aria-label={proto.open} aria-expanded={open} aria-haspopup="dialog" aria-keyshortcuts="Shift+Alt+P" onClick={() => setOpen(!open)}>
          <Icon name="prototype" size="sm" className="prototype-icon" />
          <span className="prototype-label">{proto.open}</span>
          <Icon name="expand" size="sm" />
        </Button>
      </div>
      <Drawer open={open} title={proto.title} variant="prototype" onClose={() => setOpen(false)} returnFocusTo={opener}>
        <Stack gap="md">
          <RadioGroup<Role>
            legend={proto.signInAs}
            value={state.role}
            options={[
              { value: 'farmer', label: proto.milan },
              { value: 'advisor', label: proto.jelena },
            ]}
            onChange={(role) => {
              dispatch({ type: 'set_role', role })
              go(role === 'advisor' ? 'queue' : 'welcome')
            }}
          />
          <div>
            <Button
              onClick={() => {
                dispatch({ type: 'reset' })
                go('welcome')
              }}
            >
              {proto.reset}
            </Button>
          </div>
          <section aria-labelledby="proto-jump">
            <h3 id="proto-jump">{proto.jump}</h3>
            <div className="proto-moments">
              {MOMENTS.map((id) => (
                <Button key={id} onClick={() => jumpTo(id)}>{proto.moments[id]}</Button>
              ))}
            </div>
          </section>
          <div>
            <Checkbox label={proto.taps} checked={prefs.taps} onChange={(taps) => set({ taps })} />
            <Checkbox label={proto.clean} hint={proto.cleanHint} checked={prefs.clean} onChange={(clean) => set({ clean })} />
          </div>
        </Stack>
      </Drawer>
    </>
  )
}
