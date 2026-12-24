import { useEffect, useRef, useState } from 'react'
import { proto } from '../copy/en'
import { MOMENT_GROUPS } from '../logic/moments'
import type { Role } from '../state/actions'
import { jumpTo, type RecordingPrefs } from '../state/recording'
import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { Drawer } from '../ui/Drawer'
import { Icon } from '../ui/Icon'
import { Stack } from '../ui/Layout'
import { RadioGroup } from '../ui/RadioGroup'
import { Segmented } from '../ui/Segmented'

interface Props {
  role: Role
  onRole: (role: Role) => void
  onReset: () => void
  prefs: RecordingPrefs
  setPrefs: (p: Partial<RecordingPrefs>) => void
}

/**
 * Not part of the product: who is signed in, a fresh start, a jump to each moment in the story's order, and what
 * a recording needs. A small tab opens it, on the window's right edge or above the recording frame, never inside
 * the frame. Shift + Alt + P opens it too; Shift + Alt + H hides and shows the tab.
 */
export function PrototypeControls({ role, onRole, onReset, prefs, setPrefs }: Props) {
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const hidden = useRef(prefs.hidden)
  hidden.current = prefs.hidden

  useEffect(() => {
    const toggle = () => setOpen((o) => !o)
    const key = (e: KeyboardEvent) => {
      if (!e.shiftKey || !e.altKey) return
      if (e.code === 'KeyP') toggle()
      else if (e.code === 'KeyH') setPrefs({ hidden: !hidden.current })
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    window.addEventListener('gsa-proto', toggle)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('gsa-proto', toggle)
    }
  }, [setPrefs])

  const framedSize = prefs.size !== 'window'
  const label = [proto.open, role === 'advisor' ? proto.jelenaShort : proto.milanShort, framedSize && proto.sizesShort[prefs.size as 'phone' | 'desk']].filter(Boolean).join(' · ')
  return (
    <>
      {!prefs.hidden && (
        <button ref={opener} type="button" className="proto-tab" data-framed-tab={framedSize || undefined} aria-label={label} aria-expanded={open} aria-haspopup="dialog" aria-keyshortcuts="Shift+Alt+P" onClick={() => setOpen(!open)}>
          <Icon name="prototype" size="sm" />
          <span>{label}</span>
        </button>
      )}
      <Drawer open={open} title={proto.title} variant="prototype" onClose={() => setOpen(false)} returnFocusTo={opener}>
        <Stack gap="md">
          <Segmented<Role>
            label={proto.signInAs}
            value={role}
            options={[
              { value: 'farmer', label: proto.milan },
              { value: 'advisor', label: proto.jelena },
            ]}
            onChange={(r) => {
              setOpen(false)
              onRole(r)
            }}
          />
          <div>
            <Button
              onClick={() => {
                setOpen(false)
                onReset()
              }}
            >
              <Icon name="reset" size="sm" /> {proto.reset}
            </Button>
          </div>
          <section aria-labelledby="proto-jump" className="proto-jump">
            <h3 id="proto-jump">{proto.jump}</h3>
            {MOMENT_GROUPS.map((g) => (
              <div key={g.id} className="proto-group" role="group" aria-label={proto.groups[g.id]}>
                <h4>{proto.groups[g.id]}</h4>
                <ul className="proto-moments">
                  {g.moments.map((id) => (
                    <li key={id}>
                      <button type="button" onClick={() => jumpTo(id)}>
                        {proto.moments[id]} <Icon name="disclose" size="sm" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
          <section aria-labelledby="proto-recording" className="proto-recording">
            <h3 id="proto-recording">{proto.recording}</h3>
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
            <Checkbox label={proto.ownSize} checked={prefs.ownSize} onChange={(ownSize) => setPrefs({ ownSize })} />
            <Checkbox label={proto.taps} checked={prefs.taps} onChange={(taps) => setPrefs({ taps })} />
            <Segmented<RecordingPrefs['amounts']>
              label={proto.amounts}
              value={prefs.amounts}
              options={[
                { value: 'eur', label: proto.currencies.eur },
                { value: 'rsd', label: proto.currencies.rsd },
              ]}
              onChange={(amounts) => setPrefs({ amounts })}
            />
            <Checkbox label={proto.hide} hint={proto.hideHint} checked={prefs.hidden} onChange={(h) => setPrefs({ hidden: h })} />
          </section>
        </Stack>
      </Drawer>
    </>
  )
}
