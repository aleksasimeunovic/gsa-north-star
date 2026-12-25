import { useEffect, useRef, useState } from 'react'
import { upload as copy } from '../copy/en'
import { Button } from './Button'
import { useDialogOpen } from './useDialogOpen'

/** The photo he picked, for as long as the page is open; after that a drawing stands in for it (there is no server). */
const pictures = new Map<string, string>()
export function keepPicture(name: string, file?: File) {
  if (file?.type.startsWith('image/')) pictures.set(name, URL.createObjectURL(file))
}

/** Stands in for a scanned page: a heading, lines of text, and a total or a stamp. Never a readable made-up fact. */
function Paper({ kind }: { kind: 'receipt' | 'decision' }) {
  const lines = kind === 'receipt' ? [22, 28, 34, 40] : [24, 29, 34, 39, 44, 49]
  return (
    <svg viewBox="0 0 60 76" aria-hidden="true" className="paper">
      <rect x="1" y="1" width="58" height="74" rx="2" className="paper-page" />
      <rect x="8" y="9" width={kind === 'receipt' ? 26 : 44} height="4" rx="1" className="paper-ink" />
      {lines.map((y, i) => (
        <g key={y} className="paper-line">
          <rect x="8" y={y} width={kind === 'receipt' ? 24 - (i % 2) * 6 : 44 - (i % 3) * 7} height="2" rx="1" />
          {kind === 'receipt' && <rect x="42" y={y} width="10" height="2" rx="1" />}
        </g>
      ))}
      {kind === 'receipt' ? <rect x="34" y="54" width="18" height="4" rx="1" className="paper-ink" /> : <circle cx="43" cy="62" r="7" className="paper-stamp" />}
    </svg>
  )
}

const Picture = ({ name, kind }: { name: string; kind: 'receipt' | 'decision' }) => (pictures.has(name) ? <img src={pictures.get(name)} alt="" /> : <Paper kind={kind} />)

/** A file as a small picture that opens large. `button`: the same, as a View button beside it. */
export function FilePreview({ name, kind, label, button }: { name: string; kind: 'receipt' | 'decision'; label?: string; button?: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  useDialogOpen(open)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])
  return (
    <>
      {button ? (
        <Button size="small" onClick={() => setOpen(true)} aria-label={copy.view(name)}>{copy.viewShort}</Button>
      ) : (
      <button type="button" className="file-thumb" onClick={() => setOpen(true)} aria-label={copy.view(name)}>
        <Picture name={name} kind={kind} />
        {label && <span>{label}</span>}
      </button>
      )}
      <dialog
        ref={ref}
        className="confirm-dialog file-view"
        aria-label={name}
        onCancel={(e) => {
          e.preventDefault()
          setOpen(false)
        }}
        onClick={(e) => e.target === ref.current && setOpen(false)}
      >
        {open && (
          <div className="confirm-dialog-body">
            <h2>{name}</h2>
            <Picture name={name} kind={kind} />
            <div className="confirm-dialog-actions">
              <Button autoFocus onClick={() => setOpen(false)}>{copy.close}</Button>
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}
