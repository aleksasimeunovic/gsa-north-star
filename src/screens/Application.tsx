import { useEffect } from 'react'
import { bar, home, steps } from '../copy/en'
import { isMapTask } from '../logic/application'
import { AmendBanner } from '../components/AmendBanner'
import { ActionBar } from '../components/ActionBar'
import { useApp } from '../components/AppContext'
import { setCurrentTask } from '../components/currentTask'
import { EstimateBlock } from '../components/EstimateBlock'
import { Records } from '../components/Records'
import { FieldEditor } from '../components/NewField'
import { StepOutline } from '../components/StepOutline'
import { Stepper } from '../components/Stepper'
import { AfterAnswerToast, StepView } from '../components/StepView'
import { useApplicationFlow } from '../components/useApplicationFlow'
import { Banner } from '../ui/Banner'
import { Button } from '../ui/Button'
import { Review, type MapTask } from './Review'
import { SubmitStep } from './Submit'

/**
 * His application in parts, generated around his farm, one part at a time. The stepper stays at the top,
 * also while he reviews a boundary on the map, so he always knows where he is. Inside a part, one obvious
 * next action on the left and the part at a glance on the right; the last part shows his farm and the
 * estimate before he signs.
 */
export function Application({ target, review, field }: { target: string | null; review?: string | null; field?: string | null }) {
  const { state, go } = useApp()
  // Opening a boundary review straight from a link still puts the stepper on its part.
  const flow = useApplicationFlow(target ?? (review ? `task-${review}` : field ? 'step-land' : null))
  const submitted = !!state.answers.submittedAt
  const reviewing = review && isMapTask(review as never) && !submitted ? (review as MapTask) : null
  // Drawing a field he adds, or the parcel he bought, on the map.
  const drawing = field && !submitted ? field : null
  const onMap = reviewing || drawing

  const asking = reviewing ?? (drawing ? (drawing === 'bought' ? 'field_bought' : null) : (flow.focusTask?.id ?? null))
  useEffect(() => {
    setCurrentTask(asking)
    return () => setCurrentTask(null)
  }, [asking])

  const { step, forward } = flow
  const forwardLabel = !forward ? '' : 'task' in forward ? bar.next(flow.title(forward.task)) : home.continueTo(steps.name[forward.step])

  if (submitted) {
    return (
      <Banner tone="success">
        <h1 tabIndex={-1}>{home.submitted}</h1>
        <Button variant="link" onClick={() => go('receipt')}>{home.seeReceipt}</Button>
      </Banner>
    )
  }

  return (
    <>
      <div className="step-nav">
        {/* From the map, a part in the stepper leaves the map and opens that part straight away. */}
        <Stepper
          flow={flow}
          onStep={
            onMap
              ? (id) => {
                  go('apply')
                  flow.goStep(id)
                }
              : undefined
          }
        />
      </div>
      <section id="step" className="step" aria-labelledby="step-title">
        {/* The stepper already names the part on screen; the heading stays for screen readers. */}
        <h1 id="step-title" tabIndex={-1} className="sr-only">{steps.name[step.id]}</h1>
        <AmendBanner />
        {reviewing ? (
          <>
            {/* On the map too, an answer that adds work says what and why. */}
            <AfterAnswerToast flow={flow} onMap />
            <Review id={reviewing} flow={flow} />
          </>
        ) : drawing ? (
          <FieldEditor key={drawing} id={drawing} flow={flow} />
        ) : step.id === 'submit' ? (
          // Its own scrolling column on a computer, like every other part, so nothing sits out of reach.
          <div className="step-scroll">
            <SubmitStep flow={flow} />
          </div>
        ) : (
          // One content width for every part: the task on the left, the part at a glance on the right (below on a phone).
          <div className="app-layout">
            <StepView flow={flow} />
            <aside className="app-side">
              {/* Once the part is done, its decisions are listed in the main column instead. */}
              {step.left > 0 && <StepOutline flow={flow} />}
              <Records step={step.id} onOpen={(id) => flow.show(id)} />
              {/* Beside the choice: what each tick does to his estimate, and what is still provisional. */}
              {step.id === 'measures' && <EstimateBlock />}
            </aside>
          </div>
        )}
      </section>

      {!onMap && step.id !== 'submit' && (
        <ActionBar summary={flow.toSummary}
          back={flow.back && { label: bar.back, onClick: flow.back }}
          forward={
            forward
              ? { label: forwardLabel, onClick: () => ('task' in forward ? flow.show(forward.task) : flow.goStep(forward.step)) }
              : undefined
          }
          forwardIsPrimary={flow.forwardIsPrimary}
          next={flow.focusTask?.status === 'action_required' ? flow.focusTask.id : null}
          onPick={(id) => flow.show(id)}
        />
      )}
    </>
  )
}
