import { advisor, en, formatDinars, formatHa, settled as copy, tasks } from '../copy/en'
import { advisorQueue, milanCaseState, type AdvisorCase, type CaseState } from '../logic/advisor'
import { correctionOf, UNCHANGED, type Item, type ItemId } from '../logic/status'
import { caseTrack, holderOf, meanwhile, meanwhileAdded, trackOf, type Holder, type Meanwhile, type Track as TrackData } from '../logic/waiting'
import { Banner } from '../ui/Banner'
import { Answers } from '../ui/Fact'
import { Icon } from '../ui/Icon'
import { Track } from '../ui/Track'
import { useApp, type AppCtx } from './AppContext'
import { taskTitle } from './useApplicationFlow'

const about = (n: number) => formatDinars(Math.abs(Math.round(n / 100) * 100))

/** Who acts next, as stops with the current one marked. `name`: how he is called, on Jelena's desk. */
export function WhoNext({ track, line, compact, name }: { track: TrackData; line?: string; compact?: boolean; name?: string }) {
  const at = track.now ? track.stops.indexOf(track.now) : track.stops.length
  return (
    <Track
      compact={compact}
      line={line}
      stops={track.stops.map((s, i) => ({ label: s === 'farmer' && name ? name : copy.stops[s], state: i === at ? 'now' : i < at ? 'done' : 'later' }))}
    />
  )
}

/** What counts while a check is pending, in one sentence. The amounts are worked out, never invented. */
export function countsText(m: Meanwhile, value?: string) {
  if (m.kind === 'area' && m.lessDinars > 0) return copy.area(formatHa(m.countsHa), about(m.lessDinars), formatHa(m.backHa))
  if (m.kind === 'area') return copy.value(formatHa(m.countsHa))
  if (m.kind === 'left_out') return copy.leftOut(formatHa(m.ha), about(m.moreDinars))
  return value ? copy.value(value) : copy.none
}

/** What counts until then for one of his items: its area, its number, or nothing changes. */
export function countsOf(d: AppCtx['derived'], state: AppCtx['state'], item: Item): string {
  if (item.detail === 'added_neighbour') {
    const f = state.answers.newFields.find((x) => `added_${x.id}` === item.id)
    return countsText(meanwhileAdded(d.scenario, f?.areaHa ?? 0))
  }
  const value =
    item.id === 'herd' && item.conflict
      ? tasks.herd.done(item.conflict.record)
      : item.id === 'calvings'
        ? tasks.calvings.done(d.scenario.herd!.cowsCalved)
        : item.id === 'details'
          ? oldDetails(d, state)
          : undefined
  return countsText(meanwhile(d.scenario, item), value)
}

/** The details he asked to correct, as the register still has them. */
const oldDetails = (d: AppCtx['derived'], state: AppCtx['state']) => {
  const g = d.scenario.generalData
  const now = { holder: g.holder, place: g.place, active: '' }
  return UNCHANGED.filter((w) => correctionOf(state.answers, 'details', w) !== null).map((w) => now[w]).join(', ') || undefined
}

/** The one line under the stops: whose turn it is, said in words. */
export function nextLine(item: Item, state: AppCtx['state']) {
  const jelena = milanCaseState(state)
  if (item.detail.startsWith('inherit_')) return tasks.inherit.line[jelena ?? (item.detail === 'inherit_self' ? 'self' : 'none')]
  return copy.line(en.holders[holderOf(item)])
}

/**
 * The one card for anything someone else settles, the same for the herd, the road, his name, a neighbour's field
 * and Dedovina: who acts next, whether he has to do anything, what happens next and what counts until then.
 */
export function SettledCard({ who, what, counts, track, line, rows, outcome }: { who: Holder; what: string; counts: string; track?: TrackData; line?: string; rows?: [part: string, todo: string, next: string]; outcome?: string }) {
  const name = en.holders[who]
  // Settled: what the record's owner decided is all that is left to say.
  if (outcome)
    return (
      <div className="settled">
        <WhoNext track={track!} />
        <Banner tone="success">{outcome}</Banner>
      </div>
    )
  const [part, todo, next] = rows ?? [copy.done, copy.nothing, copy.checks(name, what)]
  return (
    <div className="settled">
      <WhoNext track={track ?? { stops: ['farmer', who], now: who }} line={line ?? copy.line(name)} />
      <Answers
        items={[
          [copy.part, part],
          [copy.who, capital(name)],
          [copy.todo, todo],
          [copy.next, next],
          [copy.counts, counts],
        ]}
      />
    </div>
  )
}
const capital = (s: string) => s[0].toUpperCase() + s.slice(1)

/** The card for a problem Jelena has, in a given state: the same one on the farmer's phone and on her desk. */
export function CaseCard({ c, state }: { c: AdvisorCase; state: CaseState }) {
  const words = advisor.kind[c.kind]
  const office = en.holders[c.owner]
  const own = c.kind === 'inherited_parcel'
  return (
    <SettledCard
      who={c.owner}
      what=""
      track={caseTrack(state, c.owner)}
      line={copy.handoffLine(office, words.paper)[state]}
      rows={copy.handoff(office, words.paper, c.blocksSubmission, !!c.reply)[state]}
      counts={own ? tasks.inherit.counts : words.counts}
      outcome={state === 'resolved' && c.outcome ? (own ? tasks.inherit.outcome[c.outcome] : words.outcome[c.outcome]) : undefined}
    />
  )
}

/** The card for one of his items, as he sees it. `counts`: for one record among several he corrected. */
export function Settled({ id, counts }: { id: ItemId; counts?: string }) {
  const { derived, state } = useApp()
  const item = derived.items.find((i) => i.id === id)
  if (!item) return null
  const jelena = milanCaseState(state)
  const inherited = item.detail.startsWith('inherit_')
  const sent = inherited && advisorQueue(state).find((c) => c.itemId === id)
  if (sent) return <CaseCard c={sent} state={sent.state} />
  return (
    <SettledCard
      who={inherited ? 'land_registry' : holderOf(item)}
      what={copy.what[id.startsWith('added_') ? 'added' : id] ?? copy.what.other}
      counts={counts ?? (inherited ? tasks.inherit.counts : countsOf(derived, state, item))}
      track={trackOf(item, jelena)}
      line={nextLine(item, state)}
      rows={inherited ? tasks.inherit.answers.self : undefined}
    />
  )
}

/** Everything that waits, one by one, for the sheet before he submits and the receipt. `warn`: it lowers his payment meanwhile. */
export function WaitingList({ items, warn }: { items: Item[]; warn?: boolean }) {
  const { state } = useApp()
  const names = Object.fromEntries(state.answers.newFields.map((f) => [`added_${f.id}`, f.name]))
  return (
    <ul className="waiting-list">
      {items.map((i) => (
        <li key={i.id}>
          <strong className={warn ? 'warn-name' : undefined}>
            {warn && <Icon name="warning" size="sm" />} {taskTitle(i.id, false, names)}
          </strong>
          <WaitingLines item={i} />
        </li>
      ))}
    </ul>
  )
}

/** A thing that waits, in a list: whose turn it is and what counts until then. */
export function WaitingLines({ item }: { item: Item }) {
  const { derived, state } = useApp()
  return (
    <>
      <WhoNext compact track={trackOf(item, milanCaseState(state))} />
      <span className="hint">{copy.until(item.detail.startsWith('inherit_') ? tasks.inherit.counts : countsOf(derived, state, item))}</span>
    </>
  )
}

