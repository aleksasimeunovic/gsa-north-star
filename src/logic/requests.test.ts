import { describe, expect, it } from 'vitest'
import { advisorQueue, askedAbout, canAsk, helpState } from './advisor'
import { derive } from './derive'
import { play, readyButDedovina } from './testUtils'

describe('requests (reducer)', () => {
  it('keeps one specific problem for Jelena with his note, and logs who did it', () => {
    const s = play('second_year', { type: 'send_to_jelena', itemId: 'herd', note: '4 sold, 2 slaughtered, 3 calves born' })
    expect(s.answers.requests).toEqual([{ kind: 'jelena', itemId: 'herd', note: '4 sold, 2 slaughtered, 3 calves born', at: '2026-04-28T10:00:00Z' }])
    expect(s.history[s.history.length - 1]).toMatchObject({ actor: 'Milan', action: 'send_to_jelena' })
  })
  it('asks the record owner to check only once', () => {
    const s = play('second_year', { type: 'ask_record_check', itemId: 'details' }, { type: 'ask_record_check', itemId: 'details' })
    expect(s.answers.requests).toHaveLength(1)
  })

  const ask = { type: 'send_to_jelena', itemId: 'herd', note: '' } as const

  it('any question can go to Jelena: it is on her desk with its owner, still blocks, and stays his to answer', () => {
    const s = play('second_year', ask)
    expect(helpState(s, 'herd')).toBe('assigned')
    expect(askedAbout(s)).toEqual(['herd'])
    expect(advisorQueue(s).find((c) => c.itemId === 'herd')).toMatchObject({ kind: 'herd_count', owner: 'animal_registry', blocksSubmission: true })
    expect(derive(s).items.find((i) => i.id === 'herd')?.status).toBe('action_required')
    expect(canAsk('details')).toBe(false)
  })

  it('he can change his mind, and her side of it starts afresh', () => {
    const s = play('second_year', ask, { type: 'advisor_act', caseId: 'milan_herd', act: 'asked_farmer' }, { type: 'take_back', itemId: 'herd' })
    expect(helpState(s, 'herd')).toBeNull()
    expect(s.advisor.log).toEqual([])
    expect(helpState(play('second_year', { ...ask, itemId: 'field_upper' }, { type: 'take_back', itemId: 'field_upper' }), 'field_upper')).toBeNull()
  })

  it('answering it himself takes it off her desk', () => {
    const s = play('second_year', ask, { type: 'answer_herd', answer: 'yes' })
    expect(helpState(s, 'herd')).toBeNull()
    expect(derive(s).items.find((i) => i.id === 'herd')?.status).toBe('complete')
  })

  it('a paper she asks for goes to the right case', () => {
    const s = play('second_year', ask, { type: 'advisor_act', caseId: 'milan_herd', act: 'asked_farmer' }, { type: 'reply_to_jelena', note: 'papers.jpg', itemId: 'herd' })
    expect(helpState(s, 'herd')).toBe('assigned')
    expect(advisorQueue(s).find((c) => c.itemId === 'herd')?.reply).toBe('papers.jpg')
  })

  it('the inheritance decision sent with the problem is there from the start', () => {
    const s = play('second_year', ...readyButDedovina, { type: 'send_to_jelena', itemId: 'field_upper', note: '', file: 'decision.jpg' })
    expect(advisorQueue(s).find((c) => c.id === 'milan_dedovina')).toMatchObject({ state: 'assigned', reply: 'decision.jpg' })
  })
})
