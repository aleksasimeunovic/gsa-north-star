import { en, home, steps } from '../copy/en'
import { Progress } from '../ui/Progress'
import { StatusBadge } from '../ui/StatusBadge'
import type { Flow } from './useApplicationFlow'

/**
 * Everything in this part at a glance, in order (changes GSA found come first, since they shape the rest):
 * what's done, what's in front of him now, and what comes after. Any of it opens in the top slot.
 */
export function StepOutline({ flow }: { flow: Flow }) {
  const { tasks } = flow.step
  // A part of one task needs no panel: the task on screen is all there is.
  if (tasks.length < 2) return null
  // A field he added is his own doing, not something to check, so it never moves the bar.
  const asked = tasks.filter((t) => !t.id.startsWith('added_'))
  const left = asked.filter((t) => t.status === 'action_required').length
  const errors = flow.step.errors
  return (
    <section className="step-outline" aria-labelledby="outline-title">
      <div className="outline-head">
        <h3 id="outline-title" className="group-title">{errors ? en.readiness.headline.fix(errors) + (left > errors ? `, ${en.readiness.headline.todo(left - errors)}` : '') : steps.left(flow.step.id, left)}</h3>
        <Progress value={asked.length - left} max={asked.length} />
      </div>
      <ul className="outline-list">
        {tasks.map((t) => {
          const now = t.id === flow.focus
          return (
            <li key={t.id} data-mark={t.mark} data-now={now || undefined}>
              {/* One button per row, so the hover covers the mark and the name together. */}
              <button type="button" className="outline-row" aria-current={now ? 'true' : undefined} onClick={() => flow.show(t.id)}>
                <StatusBadge mark={t.mark} iconOnly />
                <span className="row-title">{flow.title(t.id)}</span>
                {now && <span className="row-now">{home.now}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
