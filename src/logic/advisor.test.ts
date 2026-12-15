import { describe, expect, it } from 'vitest'
import { advisorFarmers, advisorQueue, followUpDate, milanCaseState, milanOutcome } from './advisor'
import { derive } from './derive'
import { play } from './testUtils'
import type { Action } from '../state/actions'

const send: Action = { type: 'send_to_jelena', itemId: 'field_upper', note: 'I have the inheritance decision.' }
const act = (a: 'referred' | 'asked_farmer' | 'opened'): Action => ({ type: 'advisor_act', caseId: 'milan_dedovina', act: a })
const decided = (outcome: 'changed' | 'kept'): Action => ({ type: 'advisor_act', caseId: 'milan_dedovina', act: 'owner_decided', outcome })
const dedovina = (...actions: Action[]) => derive(play('second_year', ...actions)).items.find((i) => i.id === 'field_upper')!

describe('advisor queue', () => {
  it('holds only problems farmers sent; Milan appears once he sends Dedovina', () => {
    expect(advisorQueue(play('second_year'))).toEqual([])
    expect(advisorQueue(play('second_year', send)).map((c) => c.id)).toEqual(['milan_dedovina'])
  })

  it("Milan's case carries his note, his parcel and his history, and doesn't block his application", () => {
    const milan = advisorQueue(play('second_year', send))[0]
    expect(milan).toMatchObject({ state: 'assigned', note: 'I have the inheritance decision.', kind: 'inherited_parcel', owner: 'land_registry', blocksSubmission: false })
    expect(milan.parcel?.length).toBeGreaterThan(2)
    expect(milan.history.map((h) => h.action)).toEqual(['send_to_jelena'])
  })

  it('opening a case does not change who owns it', () => {
    expect(advisorQueue(play('second_year', send, act('opened')))[0].state).toBe('assigned')
  })

  it("never resolves straight from her: only the land registry's decision, after a referral, recorded as the outcome", () => {
    expect(advisorQueue(play('second_year', send, decided('changed')))[0].state).toBe('assigned')
    const r = advisorQueue(play('second_year', send, act('referred'), decided('changed')))[0]
    expect([r.state, r.outcome]).toEqual(['resolved', 'changed'])
  })

  it('a referred case says when to follow up, halfway to the application deadline', () => {
    expect(followUpDate('2026-04-28', '2026-05-26')).toBe('2026-05-12')
    expect(advisorQueue(play('second_year', send, act('referred')))[0].followUp).toBe('2026-05-12')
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
    expect(advisorQueue(s)[0]?.state ?? null).toBe(jelena)
    expect(dedovina(...actions)).toMatchObject({ status, detail })
  })

  it('his reply reaches her as what he sent', () => {
    const s = play('second_year', send, act('asked_farmer'), { type: 'reply_to_jelena', note: 'Inheritance decision.jpg' })
    expect(advisorQueue(s)[0].reply).toBe('Inheritance decision.jpg')
  })

  it("the registry's decision is the outcome Milan sees", () => {
    expect(milanOutcome(play('second_year', send, act('referred'), decided('kept')))).toBe('kept')
  })
})

describe('advisor farmers', () => {
  it('lists Milan with his application even before he sends her anything', () => {
    expect(advisorFarmers(play('second_year')).map((x) => [x.name, x.needsHer, x.hasApplication])).toEqual([['Milan Dragović', 0, true]])
  })

  it("counts a farmer's cases by who acts next", () => {
    expect(advisorFarmers(play('second_year', send, act('referred')))[0]).toMatchObject({ needsHer: 0, waiting: 1, resolved: 0 })
  })
})
