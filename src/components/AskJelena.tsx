import { useRef, useState } from 'react'
import { advisor, ask as t, en, tasks, upload } from '../copy/en'
import type { TaskId } from '../logic/application'
import { advisorQueue, canAsk, helpState, SENT_ITEM } from '../logic/advisor'
import { Banner } from '../ui/Banner'
import { Button } from '../ui/Button'
import { Drawer } from '../ui/Drawer'
import { Field } from '../ui/Field'
import { FilePreview, keepPicture } from '../ui/FilePreview'
import { Icon } from '../ui/Icon'
import { Stack, Text } from '../ui/Layout'
import { Note } from '../ui/Note'
import { RadioGroup } from '../ui/RadioGroup'
import { Upload } from '../ui/Upload'
import { useApp } from './AppContext'
import { CaseCard } from './Settled'
import { taskTitle } from './useApplicationFlow'

/**
 * Asking Jelena, the same sheet wherever he asks from: what it is about, a short note if he wants, the paper GSA
 * already knows she will need, then Send, always in view. Closing it, or changing his mind, sends nothing.
 */
export function AskDrawer({ open, ids, onClose, onSent, returnFocusTo }: { open: boolean; ids: TaskId[]; onClose: () => void; onSent?: (id: TaskId) => void; returnFocusTo: React.RefObject<HTMLElement> }) {
  const { dispatch, derived } = useApp()
  const [picked, setPicked] = useState<TaskId | null>(null)
  const [note, setNote] = useState('')
  const [file, setFile] = useState<string | null>(null)
  const id = picked && ids.includes(picked) ? picked : ids[0]
  if (!id) return null
  const inherited = id === SENT_ITEM
  const i = tasks.inherit
  const missing = derived.items.some((x) => x.detail === 'receipts_missing')
  const send = () => {
    dispatch({ type: 'send_to_jelena', itemId: id, note: note.trim(), ...(inherited && file ? { file } : {}) })
    setNote('')
    setFile(null)
    onClose()
    onSent?.(id)
  }
  return (
    <Drawer
      open={open}
      title={t.title}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      actions={
        <>
          <Button variant="primary" onClick={send}>{t.send}</Button>
          <Button onClick={onClose}>{t.changeMind}</Button>
        </>
      }
    >
      <Stack gap="section">
        {ids.length > 1 ? (
          <RadioGroup legend={t.which} options={ids.map((x) => ({ value: x, label: taskTitle(x, missing) }))} value={id} onChange={(v) => setPicked(v as TaskId)} />
        ) : (
          <Text>{t.about(taskTitle(id, missing))}</Text>
        )}
        <Field multiline rows={3} label={t.note} example={inherited ? i.noteExample : undefined} value={note} onChange={(e) => setNote(e.target.value)} />
        {/* GSA knows the land registry needs this paper, so he can send it now and she never has to ask. */}
        {inherited &&
          (file ? (
            <div className="file-row">
              <FilePreview name={file} kind="decision" />
              <span className="have-text">
                <strong>{file}</strong>
                <span>{upload.today}</span>
              </span>
              <span className="file-ok"><Icon name="check" size="sm" /> {t.attached}</span>
            </div>
          ) : (
            <Upload
              label={i.photo}
              hint={i.photoWhy}
              onDone={(f) => {
                keepPicture(i.file, f)
                setFile(i.file)
              }}
            />
          ))}
      </Stack>
    </Drawer>
  )
}

/** The quiet way out of any question: he can always hand it to Jelena, but it is never pushed on him. */
export function CantDo({ id, onSent }: { id: TaskId; onSent?: () => void }) {
  const { state, derived } = useApp()
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  // Dedovina offers her as its first answer; and Jelena, looking at his application, is already helping.
  if (state.role === 'advisor' || id === SENT_ITEM || !canAsk(id) || helpState(state, id)) return null
  if (derived.items.find((i) => i.id === id)?.status !== 'action_required') return null
  return (
    <div className="cant-do">
      <Button ref={opener} variant="ghost" aria-haspopup="dialog" onClick={() => setOpen(true)}>{t.cant}</Button>
      <AskDrawer open={open} ids={[id]} onClose={() => setOpen(false)} onSent={onSent} returnFocusTo={opener} />
    </div>
  )
}

/** A question Jelena has: who acts next in the same card as on her desk, the paper she asks for, and the way back. */
export function Asked({ id }: { id: TaskId }) {
  const { state, dispatch } = useApp()
  const c = advisorQueue(state).find((x) => x.itemId === id)
  if (!c) return null
  return (
    <Stack gap="section">
      <CaseCard c={c} state={c.state} />
      <Note kind="assumption" />
      {c.state === 'waiting_farmer' && (
        <Upload
          label={t.upload}
          onDone={(f) => {
            const name = f?.name ?? t.file
            keepPicture(name, f)
            dispatch({ type: 'reply_to_jelena', note: name, itemId: id })
          }}
        />
      )}
      <div>
        <Button onClick={() => dispatch({ type: 'take_back', itemId: id })}>{t.takeBack}</Button>
      </div>
    </Stack>
  )
}

/** Jelena's side is settled and the question is his again: what the record's owner said, over the question. */
export function AskedOutcome({ id }: { id: TaskId }) {
  const { state } = useApp()
  const c = advisorQueue(state).find((x) => x.itemId === id)
  return c?.outcome ? <Banner tone="success">{`${advisor.kind[c.kind].outcome[c.outcome]}. ${t.yours}`}</Banner> : null
}

/** In the readiness sheet: the same way out, for any of the things still left. */
export function CantDoAny({ ids, onOpen }: { ids: TaskId[]; onOpen: () => void }) {
  const { state } = useApp()
  if (state.role === 'advisor' || !askable(ids, state).length) return null
  return (
    <div className="cant-do">
      <Button variant="ghost" aria-haspopup="dialog" onClick={onOpen}>{t.cant}</Button>
    </div>
  )
}
export const askable = (ids: TaskId[], state: Parameters<typeof helpState>[0]) => ids.filter((id) => canAsk(id) && !helpState(state, id))

/** What a question he asked about says in a list. */
export function askedLine(id: TaskId, state: Parameters<typeof helpState>[0]): string | null {
  if (id === SENT_ITEM) return null
  const c = advisorQueue(state).find((x) => x.itemId === id)
  return c ? t.state[c.state](en.holders[c.owner]) : null
}
