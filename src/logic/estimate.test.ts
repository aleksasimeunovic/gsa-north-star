import { SCENARIOS } from '../data/scenarios'
import { describe, expect, it } from 'vitest'
import { estimateState, RSD_PER_EUR, toEuros } from './estimate'
import { halfSplit, lastYear, ready, run } from './testUtils'

const split = halfSplit()

describe('estimate state', () => {
  it('has no basis before he chooses an incentive, so no number (never about 0 dinars)', () => {
    expect(estimateState(run('second_year').estimate)).toBe('none')
    expect(estimateState(run('second_year', { type: 'choose_measures', chosen: ['fertiliser'] }).estimate)).toBe('none')
  })
  it('is provisional while something that could change it is unanswered, then current', () => {
    expect(estimateState(run('second_year', lastYear).estimate)).toBe('provisional')
    expect(estimateState(run('second_year', ...ready).estimate)).toBe('current')
  })
})

describe('estimate', () => {
  it('starts at 9.00 × 18,000 + 14 × 20,000 = 442,000', () => {
    const e = run('second_year', lastYear).estimate
    expect(e.totalDinars).toBe(442_000)
    expect(e.assumptions).toEqual({ eligibleAreaHa: 9, cowsCalved: 14, rates: { perHa: 18_000, perCow: 20_000 } })
  })

  it('the road takes 0.12 ha: 439,840, about 440,000, about 2,200 less', () => {
    const e = run('second_year', lastYear, { type: 'answer_road', answer: 'yes' }).estimate
    expect(e.totalDinars).toBe(439_840)
    expect(e.aboutDinars).toBe(440_000)
    expect(e.assumptions.eligibleAreaHa).toBe(8.88)
    expect(e.changes).toEqual([{ reason: 'road_took_area', areaHa: 0.12, amountDinars: -2_160, aboutDinars: -2_200 }])
  })

  it('splitting the river field does not change the estimate', () => {
    const before = run('second_year', lastYear, { type: 'answer_road', answer: 'yes' }).estimate.totalDinars
    const after = run('second_year', lastYear, { type: 'answer_road', answer: 'yes' }, { type: 'answer_river', answer: 'yes' }, split).estimate.totalDinars
    expect(after).toBe(before)
  })

  it('only chosen incentives count; ones without a known rate are named, not guessed', () => {
    const e = run('second_year', lastYear, { type: 'choose_measures', chosen: ['cows_raising_calves', 'insurance'] }).estimate
    expect(e.totalDinars).toBe(280_000)
    expect(e.unpriced).toEqual(['insurance'])
  })

  it('herd disagreement does not change the cow incentive (14 cows calved)', () => {
    const e = run('second_year', lastYear, { type: 'answer_herd', answer: 'no' }, { type: 'set_herd_count', count: 41 }).estimate
    expect(e.totalDinars).toBe(442_000)
  })

  it('is provisional while the river, the road or the incentives are unanswered, and says which', () => {
    expect(run('second_year').estimate.pending).toEqual(['field_river', 'field_road', 'field_bought', 'measures'])
    const e = run('second_year', lastYear, { type: 'answer_road', answer: 'yes' }, { type: 'answer_river', answer: 'no' }, { type: 'answer_bought', answer: 'no' }, { type: 'choose_measures', chosen: ['plant_production'] }).estimate
    expect(e.pending).toEqual([])
  })

  it('a field he adds counts only where he applies for plant production on it: 9.80 ha × 18,000 + 280,000 = 456,400', () => {
    const field = { id: 'bought', landId: 'bought', polygon: SCENARIOS.second_year.bought!.polygon, areaHa: SCENARIOS.second_year.bought!.areaHa, name: 'Lower field', crop: 'maize' as const }
    const yes = { type: 'answer_bought', answer: 'yes' } as const
    expect(run('second_year', lastYear, yes, { type: 'save_field', field }).estimate.totalDinars).toBe(456_400)
  })

})

describe('amounts in euros', () => {
  it('uses one fixed rate of 117 dinars to the euro', () => {
    expect(RSD_PER_EUR).toBe(117)
  })
  it('rounds rates and small changes to whole euros', () => {
    expect(toEuros(18_000)).toBe(154)
    expect(toEuros(20_000)).toBe(171)
    // The road strip: about 2,200 dinars less reads about €19 less.
    expect(toEuros(2_200)).toBe(19)
    expect(toEuros(-2_200)).toBe(-19)
  })
  it('rounds amounts from €1,000 to the nearest 10', () => {
    // The estimate after the road: about 440,000 dinars.
    expect(toEuros(440_000)).toBe(3_760)
    expect(toEuros(280_000)).toBe(2_390)
  })
  it('keeps whole euros for a worked-out sum', () => {
    expect(toEuros(439_840, true)).toBe(3_759)
  })
  it('never shows minus zero', () => {
    expect(Object.is(toEuros(-10), 0)).toBe(true)
  })
})
