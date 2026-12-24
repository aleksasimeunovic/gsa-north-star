import { describe, expect, it } from 'vitest'
import { ready, readyButDedovina, run } from './testUtils'
import { holderOf, meanwhile } from './waiting'

const item = (d: ReturnType<typeof run>, id: string) => d.items.find((i) => i.id === id)!

describe('what waits, and with whom', () => {
  it('Dedovina is with Jelena until she refers it, then with the land registry', () => {
    const sent = run('second_year', ...readyButDedovina, { type: 'send_to_jelena', itemId: 'field_upper', note: '' })
    expect(holderOf(item(sent, 'field_upper'))).toBe('jelena')
    const referred = run('second_year', ...readyButDedovina, { type: 'send_to_jelena', itemId: 'field_upper', note: '' }, { type: 'advisor_act', caseId: 'milan_dedovina', act: 'referred' })
    expect(holderOf(item(referred, 'field_upper'))).toBe('land_registry')
    expect(meanwhile(referred.scenario, item(referred, 'field_upper'))).toEqual({ kind: 'none' })
  })
  it('the herd is with the animal registry and changes nothing in the estimate', () => {
    const d = run('second_year', ...ready, { type: 'answer_herd', answer: 'no' }, { type: 'set_herd_count', count: 41 })
    expect(holderOf(item(d, 'herd'))).toBe('animal_registry')
    expect(meanwhile(d.scenario, item(d, 'herd'))).toEqual({ kind: 'none' })
  })
  it('the road strip: 1.68 ha counts now, 1.80 ha comes back', () => {
    const d = run('second_year', ...ready, { type: 'answer_road', answer: 'no' })
    expect(meanwhile(d.scenario, item(d, 'field_road'))).toEqual({ kind: 'area', countsHa: 1.68, backHa: 1.8, lessDinars: 2160 })
  })
})
