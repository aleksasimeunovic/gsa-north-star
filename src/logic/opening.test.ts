import { describe, expect, it } from 'vitest'
import { evidenceFor, unchangedFields, yearsAsks } from './opening'
import { ready, run } from './testUtils'

const asks = (...a: Parameters<typeof run>) => {
  const d = run(...a)
  return yearsAsks(d.scenario, d.list)
}

describe('what this year asks him about', () => {
  it('seven things on arrival, his animals as one with two questions', () => {
    const a = asks('second_year')
    expect(a.map((x) => x.id)).toEqual(['bank', 'herd', 'field_river', 'field_road', 'field_bought', 'field_upper', 'receipts'])
    expect(a[1].tasks).toEqual(['herd', 'pigs'])
    expect(a[6].mark).toBe('error')
  })
  it('a row opens its first question still waiting for him', () => {
    const a = asks('second_year', { type: 'answer_herd', answer: 'yes' })
    expect(a[1]).toMatchObject({ open: 'pigs', mark: 'todo' })
  })
  it('stays seven once everything is answered', () => {
    const a = asks('second_year', ...ready)
    expect(a).toHaveLength(7)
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
