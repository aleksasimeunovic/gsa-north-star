import { useState, type ReactNode, type RefObject } from 'react'
import { en } from '../copy/en'
import type { TaskId } from '../logic/application'
import type { Severity } from '../logic/readiness'
import type { Mark } from '../logic/severity'
import { holderOf } from '../logic/waiting'
import { Drawer } from '../ui/Drawer'
import { Icon } from '../ui/Icon'
import { StatusBadge } from '../ui/StatusBadge'
import { useApp } from './AppContext'
import { askable, AskDrawer, CantDoAny } from './AskJelena'
import { readinessCount } from './ReadinessBar'
import { taskSummary } from './TaskBodies'
import { taskTitle } from './useApplicationFlow'

const MARK: Record<Severity, Mark> = { error: 'error', todo: 'todo', look: 'waiting', waiting: 'waiting' }

/**
 * Everything the bar counts, in the order that matters: what to fix, what to answer, then what he can submit with:
 * his to look at, and what others have, each naming who has it. Each row is one tap from its place.
 */
export function ReadinessDrawer({ open, onClose, onPick, returnFocusTo }: { open: boolean; onClose: () => void; onPick: (id: TaskId) => void; returnFocusTo: RefObject<HTMLElement> }) {
  const { derived, state } = useApp()
  const r = derived.report
  const [asking, setAsking] = useState(false)
  const stops = [...r.errors, ...r.todo]
  const receiptsMissing = derived.items.some((i) => i.detail === 'receipts_missing')
  const names = Object.fromEntries(state.answers.newFields.map((f) => [`added_${f.id}`, f.name]))
  const groups: [Severity, TaskId[]][] = [
    ['error', r.errors],
    ['todo', r.todo],
    ['look', r.look],
    ['waiting', r.waiting],
  ]
  return (
    <>
    <Drawer open={open} title={readinessCount(r)} onClose={onClose} returnFocusTo={returnFocusTo}>
      {groups.map(([kind, ids]) =>
        ids.length === 0 ? null : (
          <section key={kind} className="drawer-group" aria-labelledby={`group-${kind}`}>
            <h3 id={`group-${kind}`} className="group-title">{en.readiness.group[kind]}</h3>
            <ul className="drawer-list">
              {ids.map((id) => {
                const item = derived.items.find((i) => i.id === id)
                return (
                  <Row
                    key={id}
                    mark={MARK[kind]}
                    title={taskTitle(id, receiptsMissing, names)}
                    // What waits on others says who has it; the rest says what it is about.
                    hint={kind === 'waiting' && item ? en.with(en.holders[holderOf(item)]) : taskSummary(id, derived, state)}
                    onClick={() => onPick(id)}
                  />
                )
              })}
            </ul>
          </section>
        ),
      )}
      {/* The same way out as on every question, for any of them. */}
      <CantDoAny
        ids={stops}
        onOpen={() => {
          onClose()
          setAsking(true)
        }}
      />
    </Drawer>
    <AskDrawer open={asking} ids={askable(stops, state)} onClose={() => setAsking(false)} onSent={onPick} returnFocusTo={returnFocusTo} />
    </>
  )
}

/** One thing in a list that leads to its place: one button with one hover, edge to edge. */
export function Row({ mark, title, hint, children, onClick }: { mark: Mark; title: string; hint?: string; children?: ReactNode; onClick?: () => void }) {
  const body = (
    <>
      <span className="drawer-mark">
        <StatusBadge mark={mark} iconOnly />
      </span>
      <span className="drawer-text">
        <strong>{title}</strong>
        {hint && <span className="hint">{hint}</span>}
        {children}
      </span>
      {onClick && <Icon name="disclose" />}
    </>
  )
  return <li>{onClick ? <button type="button" className="drawer-row" onClick={onClick}>{body}</button> : <div className="drawer-row" data-static>{body}</div>}</li>
}
