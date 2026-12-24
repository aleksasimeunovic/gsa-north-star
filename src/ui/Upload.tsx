import { useEffect, useRef, useState } from 'react'
import { upload as copy } from '../copy/en'
import { FileInput } from './FileInput'
import { Progress } from './Progress'

const SEND_MS = 1200
const CHECK_MS = 1300
const TICK = 100

/**
 * A photo he sends: how far it has gone, then GSA checking it, then the result where he added it. `check` is what
 * GSA does with it once it has arrived, or nothing when it goes straight to a person. Leaving midway never loses it.
 */
export function Upload({ label, hint, check, onDone }: { label: string; hint?: string; check?: string; onDone: (file?: File) => void }) {
  const [ms, setMs] = useState<number | null>(null)
  const file = useRef<File>()
  const done = useRef(onDone)
  done.current = onDone
  const pending = useRef(false)
  const total = SEND_MS + (check ? CHECK_MS : 0)
  const running = ms !== null

  useEffect(() => {
    if (!running) return
    const t = window.setInterval(() => setMs((v) => (v ?? 0) + TICK), TICK)
    return () => window.clearInterval(t)
  }, [running])
  useEffect(() => {
    if (ms === null || ms < total || !pending.current) return
    pending.current = false
    done.current(file.current)
  }, [ms, total])
  // He left while it was still going: it arrives all the same.
  useEffect(
    () => () => {
      if (pending.current) done.current(file.current)
      pending.current = false
    },
    [],
  )

  if (!running)
    return (
      <FileInput
        label={label}
        hint={hint}
        onFile={(_, f) => {
          file.current = f
          pending.current = true
          setMs(0)
        }}
      />
    )
  const sending = ms < SEND_MS
  return (
    <div className="upload" role="status">
      <span>{sending ? copy.sending : check}</span>
      <Progress value={sending ? ms : ms - SEND_MS} max={sending ? SEND_MS : CHECK_MS} />
    </div>
  )
}
