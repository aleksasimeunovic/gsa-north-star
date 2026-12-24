import { useEffect, useRef, useState } from 'react'
import { proto } from '../copy/en'
import type { Role } from '../state/actions'
import { loadState } from '../state/persist'
import { FRAME, fromSameOrigin, loadPrefs, type ProtoMessage, type RecordingPrefs } from '../state/recording'
import { PrototypeControls } from './PrototypeControls'

/**
 * Recording mode: the app in a frame of exactly the clip's size, centred on a plain page. A frame rather than a
 * box, so the app lays itself out for that width as it would on the device. The Prototype tab sits
 * above the frame's top right corner with the size, and its panel opens beside it, so neither is ever recorded.
 */
export function RecordingFrame({ prefs, setPrefs }: { prefs: RecordingPrefs; setPrefs: (p: Partial<RecordingPrefs>) => void }) {
  const size = FRAME[prefs.size as keyof typeof FRAME]
  const frame = useRef<HTMLIFrameElement>(null)
  const [role, setRole] = useState<Role>(() => loadState()?.role ?? 'farmer')
  const [src] = useState(() => `${window.location.pathname}?frame${window.location.hash}`)
  const post = (m: ProtoMessage) => frame.current?.contentWindow?.postMessage(m, window.location.origin)

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!fromSameOrigin(e) || e.source !== frame.current?.contentWindow) return
      const m = e.data as ProtoMessage
      if (m.gsa === 'toggle') window.dispatchEvent(new Event('gsa-proto'))
      // Kept in the address, so a reload opens the frame where the app was.
      if (m.gsa === 'hash') window.history.replaceState(null, '', m.hash)
      if (m.gsa === 'hide') setPrefs({ hidden: !loadPrefs().hidden })
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [setPrefs])

  return (
    <div className="rec-page">
      <div className="rec-stage" data-size={prefs.size}>
      <iframe ref={frame} className="rec-frame" title={proto.frameTitle} src={src} width={size.w} height={size.h} />
      <PrototypeControls
        role={role}
        onRole={(r) => {
          setRole(r)
          post({ gsa: 'role', role: r })
        }}
        onReset={() => post({ gsa: 'reset' })}
        prefs={prefs}
        setPrefs={setPrefs}
      />
      </div>
    </div>
  )
}
