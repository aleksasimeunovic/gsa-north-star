import { describe, expect, it } from 'vitest'
import { askedOf, evidenceFor, unchangedFields, yearsAsks } from './opening'
import { outstanding } from './readiness'
import { ready, run } from './testUtils'

const asks = (...a: Parameters<typeof run>) => {
  const d = run(...a)
  return yearsAsks(d.scenario, d.list)
}

describe('what this year asks him about', () => {
  it('eight rows on arrival, his animals as one with two questions', () => {
    const a = asks('second_year')
    expect(a.map((x) => x.id)).toEqual(['bank', 'herd', 'field_river', 'field_road', 'field_bought', 'field_upper', 'measures', 'receipts'])
    expect(a[1].tasks).toEqual(['herd', 'pigs'])
    expect(a[7].mark).toBe('error')
  })
  it('a row opens its first question still waiting for him', () => {
    const a = asks('second_year', { type: 'answer_herd', answer: 'yes' })
    expect(a[1]).toMatchObject({ open: 'pigs', mark: 'todo' })
  })
  it('the headline counts the same things as the bar, before and after he starts', () => {
    const d = run('second_year')
    expect(askedOf(d.list)).toEqual({ n: 9, answered: 0 })
    expect(outstanding(d.report).left).toBe(9)
    const later = run('second_year', { type: 'answer_herd', answer: 'yes' }, { type: 'answer_bank', answer: 'yes' })
    expect(askedOf(later.list)).toEqual({ n: 9, answered: 2 })
    expect(outstanding(later.report).left).toBe(7)
  })
  it('stays the same once everything is answered', () => {
    const a = asks('second_year', ...ready)
    expect(a).toHaveLength(8)
    expect(a.every((x) => x.mark === 'done')).toBe(true)
  })
  it('only the photo is a suspicion; everything else is a record with its date', () => {
    const { scenario } = run('second_year')
    expect(evidenceFor(scenario, 'field_river')).toEqual({ kind: 'suspect', source: 'photo', on: '2026-04-21' })
    expect(evidenceFor(scenario, 'field_bought')).toEqual({ kind: 'record', source: 'land_registry', on: '2026-02-12' })
    expect(evidenceFor(scenario, 'measures')).toBeNull()
  })
  it('two fields carried over, 2.80 ha', () => {
    const f = unchangedFields(run('second_year').scenario)
    expect(f.map((x) => x.id)).toEqual(['meadow', 'house'])
    expect(f.reduce((n, x) => n + x.areaHa, 0)).toBeCloseTo(2.8)
  })
})
