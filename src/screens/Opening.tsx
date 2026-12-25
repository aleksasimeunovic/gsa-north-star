import { en, formatHa, opening as copy, tasks } from '../copy/en'
import { ActionBar } from '../components/ActionBar'
import { useApp } from '../components/AppContext'
import { taskIcon } from '../components/taskIcon'
import { evidenceText } from '../components/Evidence'
import { stepOf } from '../logic/application'
import { askedOf, unchangedFields, yearsAsks } from '../logic/opening'
import { steps } from '../copy/en'
import { EvidenceTag } from '../ui/EvidenceTag'
import { Icon } from '../ui/Icon'
import { StatusBadge } from '../ui/StatusBadge'

/**
 * The first thing he sees: how little this year asks. What changed, each with where GSA knows it from and one tap
 * to its question; then what carried over, with nothing to do. One primary: start, or carry on where he is.
 */
export function Opening() {
  const { derived, go } = useApp()
  const { scenario: s, list } = derived
  const asks = yearsAsks(s, list)
  const { n, answered } = askedOf(list)
  const started = list.done.length + list.waiting.length > 0
  const blurry = derived.items.some((i) => i.detail === 'receipts_unreadable')
  const unchanged = unchangedFields(s)
  const last = s.measures.filter((m) => m.lastYear)
  const next = list.next === null ? 'submit' : list.next
  const nextStep = next === 'submit' ? 'submit' : stepOf(next)

  return (
    <div className="opening">
      <header className="opening-head">
        <h1 tabIndex={-1}>{copy.title(s.generalData.holder.split(' ')[0], n)}</h1>
        {started && <p className="hint" role="status">{copy.progress(answered, n)}</p>}
      </header>
      <ol className="opening-list">
        {asks.map((a) => (
          <li key={a.id}>
            <button type="button" className="opening-row" onClick={() => (a.id === 'renewal' ? go('renewal') : go('apply', `task-${a.open}`))}>
              <span className="opening-icon" aria-hidden="true"><Icon name={taskIcon(a.id)} /></span>
              <span className="opening-text">
                <strong>{a.id === 'receipts' && !blurry ? tasks.title.receipts : copy.ask[a.id]}</strong>
                {a.evidence && <EvidenceTag kind={a.evidence.kind}>{evidenceText(a.evidence)}</EvidenceTag>}
                {a.id === 'measures' && a.mark === 'todo' && <span className="hint">{copy.incentives(last.length)}</span>}
              </span>
              <span className="opening-side">
                {/* One row, two questions: said, so the rows add up to the number in the headline. */}
                {a.tasks.length > 1 && a.mark !== 'done' && a.mark !== 'waiting' && <span className="hint">{copy.questions(a.tasks.length)}</span>}
                {/* Before he starts, every row is a question; a mark says only what's different about a row. */}
                {(started || a.mark === 'error') && (
                  <>
                    <span className="wide-only"><StatusBadge mark={a.mark} /></span>
                    <span className="phone-only"><StatusBadge mark={a.mark} iconOnly /></span>
                  </>
                )}
              </span>
              <Icon name="disclose" size="sm" />
            </button>
          </li>
        ))}
      </ol>
      <section className="opening-kept" aria-labelledby="kept-title">
        <h2 id="kept-title">{copy.kept}</h2>
        <ul>
          <li>
            <Icon name="check" size="sm" />
            <span>
              <strong>{copy.fields(unchanged.length)}</strong> {unchanged.map((f) => en.fields[f.id]).join(` ${copy.and} `)}, {formatHa(unchanged.reduce((n, f) => n + f.areaHa, 0))}
            </span>
          </li>
          <li>
            <Icon name="check" size="sm" />
            <span><strong>{copy.details}</strong> {s.generalData.holder}, {s.generalData.place}</span>
          </li>
        </ul>
      </section>
      <ActionBar
        forward={{ label: started ? copy.continue(steps.name[nextStep]) : copy.start(copy.ask[next ?? ''] ?? copy.ask.bank), onClick: () => (next === 'submit' ? go('apply', 'step-submit') : go('apply', `task-${next}`)) }}
        forwardIsPrimary
        onPick={(id) => (id === 'renewal' ? go('renewal') : go('apply', `task-${id}`))}
      />
    </div>
  )
}
