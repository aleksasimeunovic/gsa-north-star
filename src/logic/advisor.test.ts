import { describe, expect, it } from 'vitest'
import { advisorFarmers, advisorQueue, followUpDate, milanCaseState, milanOutcome, withoutRepeats } from './advisor'
import { derive } from './derive'
import { play } from './testUtils'
import type { Action, AppState } from '../state/actions'

const send: Action = { type: 'send_to_jelena', itemId: 'field_upper', note: 'I have the inheritance decision.' }
const act = (a: 'referred' | 'asked_farmer' | 'opened'): Action => ({ type: 'advisor_act', caseId: 'milan_dedovina', act: a })
const decided = (outcome: 'changed' | 'kept'): Action => ({ type: 'advisor_act', caseId: 'milan_dedovina', act: 'owner_decided', outcome })
const dedovina = (...actions: Action[]) => derive(play('second_year', ...actions)).items.find((i) => i.id === 'field_upper')!

const milanCase = (s: AppState) => advisorQueue(s).find((c) => c.id === 'milan_dedovina')

describe('advisor queue', () => {
  it('holds only problems farmers sent; Milan appears once he sends Dedovina', () => {
    expect(milanCase(play('second_year'))).toBeUndefined()
    expect(milanCase(play('second_year', send))).toBeDefined()
  })

  it("Milan's case carries his note, his parcel and his history, and doesn't block his application", () => {
    const milan = milanCase(play('second_year', send))!
    expect(milan).toMatchObject({ state: 'assigned', note: 'I have the inheritance decision.', kind: 'inherited_parcel', owner: 'land_registry', blocksSubmission: false })
    expect(milan.parcel?.length).toBeGreaterThan(2)
    expect(milan.events.map((h) => h.action)).toEqual(['send_to_jelena'])
  })

  it('the invented cases cover every state, hers first, and what blocks submission first of all', () => {
    const states = advisorQueue(play('second_year')).map((c) => c.state)
    expect(new Set(states)).toEqual(new Set(['assigned', 'waiting_farmer', 'waiting_office', 'resolved']))
    expect(states[0]).toBe('assigned')
    expect(advisorQueue(play('second_year'))[0].blocksSubmission).toBe(true)
    expect(advisorQueue(play('second_year')).filter((c) => c.state === 'waiting_office').every((c) => c.followUp)).toBe(true)
  })

  it("a case's history holds only what happened on it, once each; all activity holds the rest", () => {
    const c = milanCase(play('second_year', { type: 'answer_herd', answer: 'yes' }, send, act('opened'), act('opened'), act('asked_farmer'), { type: 'reply_to_jelena', note: 'x' }))!
    expect(c.events.map((h) => [h.actor, h.action])).toEqual([['Milan', 'send_to_jelena'], ['Jelena', 'asked_farmer'], ['Milan', 'farmer_replied']])
    expect(c.activity.map((h) => h.action)).toEqual(['answer_herd', 'send_to_jelena', 'opened', 'asked_farmer', 'farmer_replied'])
    expect(withoutRepeats([{ at: '1', actor: 'a', action: 'x' }, { at: '2', actor: 'a', action: 'x' }])).toHaveLength(1)
  })

  it('she can take back her last act, never what the farmer did', () => {
    expect(milanCase(play('second_year', send, act('referred'), { type: 'undo_advisor', caseId: 'milan_dedovina' }))!.state).toBe('assigned')
    expect(milanCase(play('second_year', send, act('asked_farmer'), { type: 'reply_to_jelena', note: 'x' }, { type: 'undo_advisor', caseId: 'milan_dedovina' }))!.reply).toBe('x')
  })

  it('opening a case does not change who owns it', () => {
    expect(milanCase(play('second_year', send, act('opened')))!.state).toBe('assigned')
  })

  it("never resolves straight from her: only the land registry's decision, after a referral, recorded as the outcome", () => {
    expect(milanCase(play('second_year', send, decided('changed')))!.state).toBe('assigned')
    const r = milanCase(play('second_year', send, act('referred'), decided('changed')))!
    expect([r.state, r.outcome]).toEqual(['resolved', 'changed'])
  })

  it('a referred case says when to follow up, halfway to the application deadline', () => {
    expect(followUpDate('2026-04-28', '2026-05-26')).toBe('2026-05-12')
    expect(milanCase(play('second_year', send, act('referred')))!.followUp).toBe('2026-05-12')
  })
})

describe('both sides read the same state', () => {
  const steps: [string, Action[], string | null, string, string][] = [
    ['not sent', [], null, 'action_required', 'inherit_unanswered'],
    ['sent', [send], 'assigned', 'awaiting_verification', 'inherit_with_jelena'],
    ['she asks for his papers', [send, act('asked_farmer')], 'waiting_farmer', 'action_required', 'inherit_jelena_asks'],
    ['he sends them', [send, act('asked_farmer'), { type: 'reply_to_jelena', note: 'Inheritance decision.jpg' }], 'assigned', 'awaiting_verification', 'inherit_with_jelena'],
    ['she refers it', [send, act('referred')], 'waiting_office', 'awaiting_verification', 'inherit_referred'],
    ['the registry decides', [send, act('referred'), decided('changed')], 'resolved', 'complete', 'inherit_settled'],
  ]
  it.each(steps)('%s', (_, actions, jelena, status, detail) => {
    const s = play('second_year', ...actions)
    expect(milanCaseState(s)).toBe(jelena)
    expect(milanCase(s)?.state ?? null).toBe(jelena)
    expect(dedovina(...actions)).toMatchObject({ status, detail })
  })

  it('his reply reaches her as what he sent', () => {
    const s = play('second_year', send, act('asked_farmer'), { type: 'reply_to_jelena', note: 'Inheritance decision.jpg' })
    expect(milanCase(s)!.reply).toBe('Inheritance decision.jpg')
  })

  it("the registry's decision is the outcome Milan sees", () => {
    expect(milanOutcome(play('second_year', send, act('referred'), decided('kept')))).toBe('kept')
  })
})

describe('advisor farmers', () => {
  it('lists Milan with his application even before he sends her anything', () => {
    expect(advisorFarmers(play('second_year')).filter((x) => x.hasApplication).map((x) => [x.name, x.needsHer])).toEqual([['Milan Dragović', 0]])
  })

  it("counts a farmer's cases by who acts next", () => {
    expect(advisorFarmers(play('second_year', send, act('referred'))).find((x) => x.hasApplication)).toMatchObject({ needsHer: 0, waiting: 1, resolved: 0 })
  })
})
