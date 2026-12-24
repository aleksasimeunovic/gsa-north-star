import { describe, expect, it } from 'vitest'
import { ready, readyButDedovina, run } from './testUtils'
import { holderOf, meanwhile, trackOf } from './waiting'

const item = (d: ReturnType<typeof run>, id: string) => d.items.find((i) => i.id === id)!

describe('what waits, and with whom', () => {
  it('Dedovina is with Jelena until she refers it, then with the land registry', () => {
    const sent = run('second_year', ...readyButDedovina, { type: 'send_to_jelena', itemId: 'field_upper', note: '' })
    expect(holderOf(item(sent, 'field_upper'))).toBe('jelena')
    const referred = run('second_year', ...readyButDedovina, { type: 'send_to_jelena', itemId: 'field_upper', note: '' }, { type: 'advisor_act', caseId: 'milan_dedovina', act: 'referred' })
    expect(holderOf(item(referred, 'field_upper'))).toBe('land_registry')
    expect(meanwhile(referred.scenario, item(referred, 'field_upper'))).toEqual({ kind: 'none' })
  })
  it('says who acts next on Dedovina at every step, and never names Jelena when he goes himself', () => {
    const t = (detail: string, jelena: Parameters<typeof trackOf>[1] = null) => trackOf({ id: 'field_upper', detail } as never, jelena)
    expect(t('inherit_unanswered')).toEqual({ stops: ['farmer', 'jelena', 'land_registry'], now: 'farmer' })
    expect(t('inherit_self')).toEqual({ stops: ['farmer', 'land_registry'], now: 'farmer' })
    expect(t('inherit_with_jelena', 'assigned').now).toBe('jelena')
    expect(t('inherit_jelena_asks', 'waiting_farmer').now).toBe('farmer')
    expect(t('inherit_referred', 'waiting_office').now).toBe('land_registry')
    expect(t('inherit_settled', 'resolved').now).toBeNull()
    expect(trackOf({ id: 'herd', detail: 'herd_differs' })).toEqual({ stops: ['farmer', 'animal_registry'], now: 'animal_registry' })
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
