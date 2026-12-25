import { useEffect, useRef, useState } from 'react'
import { bar, en, finish } from '../copy/en'
import { ActionBar } from '../components/ActionBar'
import { useApp } from '../components/AppContext'
import { EstimateBlock } from '../components/EstimateBlock'
import { PartSummary } from '../components/PartSummary'
import { nextActionLabel, readinessDetail, readinessTone } from '../components/ReadinessBar'
import { UnchangedReview } from '../components/UnchangedReview'
import { setFromSummary } from '../components/fromSummary'
import type { Flow } from '../components/useApplicationFlow'
import { stoppers } from '../logic/readiness'
import { forgetSubmitStart, submitStart } from '../state/recording'
import { STATE_CHECKS, submitCheck } from '../logic/submit'
import { Icon } from '../ui/Icon'
import { Card } from '../ui/Card'
import { Checkbox } from '../ui/Checkbox'
import { Button } from '../ui/Button'
import { Drawer } from '../ui/Drawer'
import { Stack, Text } from '../ui/Layout'
import { WaitingList } from '../components/Settled'

/**
 * The last part: his application part by part, with what is left to do inside each part, the estimate and
 * what GSA reused, then an unambiguous submission: what the state still checks, the declaration, one primary action.
 */
export function SubmitStep({ flow }: { flow: Flow }) {
  const { derived, state, dispatch, go } = useApp()
  const { readiness } = derived
  const signed = state.answers.declarationsSigned
  const check = submitCheck(readiness, signed)
  // What is wrong comes before what he hasn't answered, so the button never walks past the blocker.
  const left = stoppers(derived.report)
  const [unsigned, setUnsigned] = useState(false)
  /** A submitted application he opened again: he sends changes, not a new application. */
  const amending = !!state.sent
  // Things that wait or that he may look at: shown once before he submits, never as a block.
  const itemsOf = (ids: string[]) => ids.flatMap((id) => derived.items.filter((i) => i.id === id))
  const warnings = itemsOf(derived.report.look)
  const waiting = itemsOf(derived.report.waiting)
  const open = [...warnings, ...waiting]
  // A recording can start at the last check.
  const [asking, setAsking] = useState(() => left.length === 0 && open.length > 0 && submitStart() === 'before')
  useEffect(() => forgetSubmitStart(), [])
  const button = useRef<HTMLElement | null>(null)
  const send = () => {
    dispatch({ type: 'submit' })
    go('receipt')
  }
  const goTo = (id: (typeof left)[number]) => {
    setFromSummary(true)
    if (id === 'renewal') go('renewal')
    else flow.show(id)
  }

  return (
    <Stack gap="lg">
      {/* The verdict first in every state, the same sign and words as the bar: what's left, or ready (round 30). */}
      <div className="submit-verdict" data-tone={readinessTone(derived.report)}>
        <Icon name={left.length === 0 ? 'complete' : derived.report.errors.length ? 'error' : 'todo'} />
        <div>
          <h2>{left.length > 0 ? en.readiness.headline.blocked : en.readiness.headline.ready}</h2>
          {left.length > 0 ? (
            <Text variant="secondary">{finish.submit.leftIn(readinessDetail(derived.report) ?? '', derived.list.steps.filter((st) => st.id !== 'submit' && st.left > 0).length)}</Text>
          ) : (
            readinessDetail(derived.report) && <Text variant="secondary">{readinessDetail(derived.report)}</Text>
          )}
        </div>
      </div>
      <div className="submit-picture">
        <PartSummary onPick={goTo} />
        <div className="submit-side">
          <EstimateBlock />
          <UnchangedReview />
        </div>
      </div>

      {left.length === 0 && (
        <>
          {/* Ready is not approved: what the state still checks, in the same heading. */}
          <section className="status-section" aria-labelledby="checks-title">
            <h3 id="checks-title">{finish.submit.readyTitle}</h3>
            <ul className="status-list">
              {STATE_CHECKS.map((c) => (
                <li key={c}>
                  {/* Not done: what the state will still check, so good to know, not a tick. */}
                  <Icon name="info" />
                  <span>{finish.submit.checks[c]}</span>
                </li>
              ))}
            </ul>
          </section>
          <Card title={finish.submit.declarationTitle} headingLevel={3}>
            <Checkbox
              id="declaration"
              label={finish.submit.declaration}
              checked={signed}
              error={unsigned && !signed ? finish.submit.signFirst : undefined}
              onChange={(v) => dispatch({ type: 'sign_declarations', signed: v })}
            />
          </Card>
        </>
      )}

      {/* One primary action: submit when nothing is left, otherwise the first thing that is. */}
      <ActionBar
        back={flow.back && { label: bar.back, onClick: flow.back }}
        forward={
          left.length > 0
            ? { label: derived.report.errors.length ? nextActionLabel(left[0], derived.items) : finish.submit.goTo(flow.title(left[0])), onClick: () => goTo(left[0]) }
            : {
                label: amending ? finish.amend.send : finish.submit.button,
                // Never a grey button with no reason: unsigned, it takes him to the declaration and says why.
                onClick: () => {
                  if (!check.canSubmit) {
                    setUnsigned(true)
                    const box = document.getElementById('declaration')
                    box?.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
                    box?.focus({ preventScroll: true })
                    return
                  }
                  button.current = document.activeElement as HTMLElement
                  if (open.length > 0) setAsking(true)
                  else send()
                },
              }
        }
        forwardIsPrimary
        onPick={goTo}
      />
      {/* What takes money off his payment is a warning, said first and by name; what only waits comes after. */}
      <Drawer
        open={asking}
        title={warnings.length ? finish.submit.before.warnTitle : finish.submit.before.title}
        onClose={() => setAsking(false)}
        returnFocusTo={button}
        actions={
          <>
            <Button variant="primary" onClick={send}>{amending ? finish.amend.send : finish.submit.button}</Button>
            <Button
              onClick={() => {
                setAsking(false)
                goTo(open[0].id as (typeof left)[number])
              }}
            >
              {finish.submit.before.review}
            </Button>
          </>
        }
      >
        <Text>{warnings.length ? finish.submit.before.warnLead : finish.submit.before.lead}</Text>
        {warnings.length > 0 && <WaitingList items={warnings} warn />}
        {waiting.length > 0 && (
          <section className="drawer-group" aria-label={en.readiness.group.waiting}>
            {warnings.length > 0 && <h3 className="group-title">{en.readiness.group.waiting}</h3>}
            <WaitingList items={waiting} />
          </section>
        )}
      </Drawer>
    </Stack>
  )
}
