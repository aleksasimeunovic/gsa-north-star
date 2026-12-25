import { setFromSummary } from './fromSummary'
import { steps as copy } from '../copy/en'
import { Icon } from '../ui/Icon'
import { MARK_ICON } from '../ui/StatusBadge'
import { Progress } from '../ui/Progress'
import { useApp } from './AppContext'
import { SaveStatus } from './SaveStatus'
import { stepIcon } from './taskIcon'
import { stepMark, type Step, type StepId } from '../logic/application'
import type { Flow } from './useApplicationFlow'

/**
 * The parts of his application, generated around his farm: a part with nothing for his farm is left out.
 * Any part can be opened, and each always says where it stands, the open one too, in the same four states as
 * everything else. On a phone it shrinks to where he is, how that part stands and a bar.
 */
export function Stepper({ flow, onStep = flow.goStep }: { flow: Flow; onStep?: (id: StepId) => void }) {
  const { derived } = useApp()
  const list = derived.list.steps
  const at = flow.index + 1
  const part = flow.step
  const ready = derived.report.verdict === 'ready'
  // The Summary has no work of its own: it says whether he can submit.
  const stateOf = (s: Step) => {
    if (s.id === 'submit') return { mark: ready ? ('done' as const) : null, text: ready ? copy.ready : copy.notReady }
    const mark = stepMark(s)
    return { mark, text: copy.status(mark, s.left, s.errors) }
  }
  const here = stateOf(part)
  return (
    <nav aria-label={copy.label} className="stepper">
      {/* On a phone: the part he is in and how far along it he is. */}
      <div className="stepper-compact">
        <p aria-hidden="true">
          <strong>{copy.name[part.id]}</strong> <span>· {copy.of(at, list.length)}</span> <span className="step-status" data-mark={here.mark ?? undefined}>{here.mark && <Icon name={MARK_ICON[here.mark]} size="sm" />}{here.text}</span>
        </p>
        <SaveStatus />
      </div>
      <div className="stepper-bar">
        <Progress value={at} max={list.length} />
      </div>
      <ol>
        {list.map((s, i) => {
          const current = s.id === flow.step.id
          const { mark, text } = stateOf(s)
          return (
            <li key={s.id} data-state={current ? 'current' : 'todo'} data-mark={mark ?? undefined}>
              <button type="button" aria-current={current ? 'step' : undefined} onClick={() => {
                setFromSummary(false)
                onStep(s.id)
              }}>
                <span className="step-mark" aria-hidden="true">
                  <Icon name={stepIcon(s.id)} size="lg" />
                  <span className="sr-only">{i + 1}</span>
                </span>
                <span className="step-text">
                  <span className="step-name">{copy.name[s.id]}</span>
                  <span className="step-status">{mark && <Icon name={MARK_ICON[mark]} size="sm" />}{text}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
