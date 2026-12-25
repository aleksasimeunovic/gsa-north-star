import { describe, expect, it } from 'vitest'
import type { Action } from '../state/actions'
import { daysLeft, outstanding, stoppers } from './readiness'
import { ready, run } from './testUtils'

describe('application state', () => {
  it('action required until every task is done', () => {
    const r = run('second_year').readiness
    expect(r.state).toBe('action_required')
    expect(r.counts.action_required).toBe(9)
    expect(r.canSubmit).toBe(false)
  })

  it('counts every thing left, across the parts', () => {
    // Cows that calved are the registry's record: reused, not asked (round 10, Aleksa).
    expect(run('second_year').list.todo).toHaveLength(9)
  })

  it('one thing to fix never reads as the only thing left', () => {
    // The blurry receipt is the one error; everything he hasn't answered still counts.
    expect(outstanding(run('second_year').report)).toEqual({ left: 9, fix: 1 })
    expect(outstanding(run('second_year', ...ready).report)).toEqual({ left: 0, fix: 0 })
  })

  it('ready to submit once nothing needs his action', () => {
    expect(run('second_year', ...ready).readiness.state).toBe('ready_to_submit')
  })

  it('awaiting verification does not block (assumption to confirm with the ministry)', () => {
    const r = run('second_year', ...ready, { type: 'answer_herd', answer: 'no' }, { type: 'set_herd_count', count: 41 }).readiness
    expect(r.state).toBe('ready_to_submit')
    expect(r.awaiting.map((i) => i.id)).toEqual(['herd'])
  })

  it('payment impact never blocks', () => {
    const r = run('second_year', ...ready)
    expect(r.items.find((i) => i.id === 'field_road')!.paymentImpact).toBeDefined()
    expect(r.readiness.canSubmit).toBe(true)
  })

  it('an incentive still needing something blocks until it is added', () => {
    const chosen: Action = { type: 'choose_measures', chosen: ['plant_production', 'insurance'] }
    expect(run('second_year', ...ready, chosen).readiness.state).toBe('action_required')
    const saved: Action = { type: 'save_measure', measureId: 'insurance', inputs: { 'insurance.insurer': 'DDOR', 'insurance.policy': 'policy.pdf' } }
    expect(run('second_year', ...ready, chosen, saved).readiness.state).toBe('ready_to_submit')
  })

  it('submitted after submit', () => {
    expect(run('second_year', ...ready, { type: 'sign_declarations', signed: true }, { type: 'submit' }).readiness.state).toBe('submitted')
  })

  it('days left is the difference between two dates: 0 on the last day, below 0 after it', () => {
    expect(daysLeft('2026-04-28', '2026-05-26')).toBe(28)
    expect(daysLeft('2026-05-26', '2026-05-26')).toBe(0)
    expect(daysLeft('2026-06-01', '2026-05-26')).toBe(-6)
  })
})

describe('readiness verdict', () => {
  it("work not done yet is to do, not an error, and still stops him submitting; only the blurry receipt is an error", () => {
    const r = run('second_year').report
    expect(r.verdict).toBe('blocked')
    expect(r.todo).toHaveLength(8)
    expect(r.errors).toEqual(['receipts'])
  })

  it('what is wrong comes before what he has not answered', () => {
    expect(stoppers(run('second_year').report).slice(0, 2)).toEqual(['receipts', 'bank'])
  })

  it('a ruled-out incentive is an error', () => {
    const r = run('second_year', { type: 'choose_measures', chosen: ['breeding_cattle'], inputs: { 'breeding_cattle.herd_book': 'no' } }).report
    expect(r.errors).toContain('measures')
  })

  it('the road lowers the payment: a fact, not something to look at', () => {
    const r = run('second_year', ...ready).report
    expect(r.verdict).toBe('ready')
    expect([...r.look, ...r.waiting]).toEqual([])
  })

  it('a check never stops him submitting, and is not something to look at', () => {
    const r = run(
      'second_year',
      ...ready,
      { type: 'answer_herd', answer: 'no' },
      { type: 'set_herd_count', count: 41 },
      { type: 'answer_road', answer: 'yes' },
    ).report
    expect(r.verdict).toBe('ready')
    expect(r.errors).toEqual([])
    expect(r.look).toEqual([])
    expect(r.waiting).toEqual(['herd'])
  })

  it('a check that takes something off his payment is a warning: he looks at it once, then can submit', () => {
    const r = run('second_year', ...ready, { type: 'answer_road', answer: 'no' }).report
    expect(r.verdict).toBe('ready')
    expect(r.look).toEqual(['field_road'])
    expect(r.waiting).toEqual([])
  })

  it('an incentive without a rate is good to know, not a warning', () => {
    const r = run('second_year', ...ready, { type: 'choose_measures', chosen: ['plant_production', 'fertiliser'] }).report
    expect(r.info).toContain('unpriced')
  })
})

describe("a field that overlaps a neighbour's", () => {
  const square = [{ x: 290, y: 228 }, { x: 372, y: 240 }, { x: 414, y: 243 }, { x: 411, y: 284 }, { x: 313, y: 288 }, { x: 280, y: 282 }]
  const kept: Action = { type: 'save_field', field: { id: 'f1', landId: 'drawn', polygon: square, areaHa: 0.86, name: 'Ledina', crop: 'wheat', neighbourHa: 0.06 } }

  it('is a thing to look at, not an error: he can submit', () => {
    const d = run('second_year', ...ready, kept)
    expect(d.items.find((i) => i.id === 'added_f1')?.status).toBe('awaiting_verification')
    expect(d.report.errors).toEqual([])
    expect(d.report.verdict).toBe('ready')
    expect(d.report.look).toEqual(['added_f1'])
    expect(d.report.waiting).toEqual([])
    expect(d.readiness.canSubmit).toBe(true)
  })

  it('waits outside the estimate until it is settled', () => {
    const without = run('second_year', ...ready).estimate.totalDinars
    expect(run('second_year', ...ready, kept).estimate.totalDinars).toBe(without)
    const clear: Action = { type: 'save_field', field: { id: 'f1', landId: 'drawn', polygon: square, areaHa: 0.86, name: 'Ledina', crop: 'wheat' } }
    expect(run('second_year', ...ready, clear).estimate.totalDinars).toBeGreaterThan(without)
  })
})
