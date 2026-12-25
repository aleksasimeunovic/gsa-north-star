import { steps, tasks } from '../copy/en'
import type { Step, Task, TaskId } from '../logic/application'
import { stepMark } from '../logic/application'
import { Icon } from '../ui/Icon'
import { StatusBadge } from '../ui/StatusBadge'
import { useApp } from './AppContext'
import { Row } from './ReadinessDrawer'
import { WaitingLines } from './Settled'
import { taskSummary } from './TaskBodies'
import { stepIcon } from './taskIcon'
import { taskTitle } from './useApplicationFlow'

// What needs him first: what's wrong, then what's left, then what to look at; what's done comes after.
const ORDER = { error: 0, todo: 1, waiting: 2, done: 3 } as const

/**
 * His application part by part, as he is about to declare it. Each part says where it stands, then what he
 * still has to do there, said as the thing to do and leading to it, then what he declared. Nothing else on
 * the page repeats it.
 */
export function PartSummary({ onPick }: { onPick: (id: TaskId) => void }) {
  const { derived } = useApp()
  const parts = derived.list.steps.filter((s) => s.id !== 'submit')
  return (
    <div className="part-summaries">
      {parts.map((s) => (
        <Part key={s.id} step={s} onPick={onPick} />
      ))}
    </div>
  )
}

function Part({ step, onPick }: { step: Step; onPick: (id: TaskId) => void }) {
  const { derived, state } = useApp()
  const receiptsMissing = derived.items.some((i) => i.detail === 'receipts_missing')
  const sorted = [...step.tasks].sort((a, b) => ORDER[a.mark] - ORDER[b.mark])
  const unreadable = derived.items.some((i) => i.detail === 'receipts_unreadable')
  // What's left is said as the thing to do: the task's action, or the fix for what's wrong.
  const title = (t: Task) => {
    if (t.mark === 'error' && t.id === 'receipts' && unreadable) return tasks.unreadable.action
    if (t.mark === 'todo') return tasks.action[t.id] ?? taskTitle(t.id, receiptsMissing)
    return taskTitle(t.id, receiptsMissing)
  }
  return (
    <section className="part-summary" aria-labelledby={`part-${step.id}`}>
      <header className="part-summary-head">
        <span className="part-summary-icon" aria-hidden="true">
          <Icon name={stepIcon(step.id)} />
        </span>
        <h3 id={`part-${step.id}`}>{steps.name[step.id]}</h3>
        <PartState step={step} />
      </header>
      <ul className="drawer-list">
        {sorted.map((t) => {
          return (
            <Row
              key={t.id}
              mark={t.mark}
              title={title(t)}
              hint={t.mark === 'waiting' ? undefined : taskSummary(t.id, derived, state)}
              // What isn't done leads to where he finishes it; what's done leads to where he can change it.
              onClick={() => onPick(t.id)}
            >
              {t.mark === 'waiting' && <WaitingLines item={derived.items.find((i) => i.id === t.id)!} />}
            </Row>
          )
        })}
      </ul>
    </section>
  )
}

/** Where the part stands, in the same words and marks as the stepper. */
function PartState({ step }: { step: Step }) {
  const mark = stepMark(step)
  // The same fix is a row under its own part, so here the part only points to it.
  return <StatusBadge mark={mark}>{step.fixIn && step.left === 0 ? steps.fixIn(steps.name[step.fixIn]) : steps.status(mark, step.left, step.errors)}</StatusBadge>
}

