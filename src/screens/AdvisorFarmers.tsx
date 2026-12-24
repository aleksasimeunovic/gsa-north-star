import { advisor, en } from '../copy/en'
import { useApp } from '../components/AppContext'
import { readinessCount } from '../components/ReadinessBar'
import { advisorFarmers, firstName, type AdvisorFarmer } from '../logic/advisor'
import { Icon } from '../ui/Icon'

const f = advisor.farmers

/** What of a farmer's cases waits on her, on others, or is done: one line, hers first. */
const workLine = (x: AdvisorFarmer) =>
  !x.cases.length ? f.none : [x.needsHer && f.needsYou(x.needsHer), x.waiting && f.waiting(x.waiting), x.resolved && f.resolved(x.resolved)].filter(Boolean).join(' · ')

/** Every farmer Jelena works with, the ones who need her first. Each opens on their application, or on their case. */
export function AdvisorFarmers() {
  const { state, derived, go } = useApp()
  return (
    <div className="farmers">
      <h1 tabIndex={-1}>{f.title}</h1>
      <ul className="farmer-list">
        {advisorFarmers(state).map((x) => (
          <li key={x.name}>
            <button type="button" className="farmer-row" onClick={() => (x.hasApplication ? go('apply') : go('queue', x.cases[0]?.id))}>
              <Icon name="farmer" />
              <span className="farmer-text">
                <strong>{x.name}</strong>
                <span>{workLine(x)}</span>
                {x.cases.map((c) => (
                  <span key={c.id} className="farmer-case">
                    {advisor.kind[c.kind].problem}. {advisor.next[c.state](firstName(c.farmer), en.holders[c.owner])}
                  </span>
                ))}
              </span>
              <span className="farmer-app">{x.hasApplication ? `${f.application}: ${readinessCount(derived.report)}` : f.openCase}</span>
              <Icon name="disclose" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
