import { describe, expect, it } from 'vitest'
import { derive } from './derive'
import { advisorQueue } from './advisor'
import { moment, MOMENTS, splitSeed } from './moments'
import { followsEdge, shapeProblem } from './geometry'
import { outstanding } from './readiness'
import { SCENARIOS } from '../data/scenarios'
import { cornerProblem, drawContext, drawIssues, outlineProblem } from './drawing'

const item = (id: Parameters<typeof moment>[0], itemId: string) => derive(moment(id).state).items.find((i) => i.id === itemId)

describe('recording moments', () => {
  it('every moment starts clean: nothing to undo, Milan unless the clip is Jelena\'s', () => {
    for (const id of MOMENTS) {
      const m = moment(id)
      expect(m.state.past).toEqual([])
      expect(m.state.role).toBe(id === 'service_jelena' || id === 'service_refer' ? 'advisor' : 'farmer')
    }
  })

  it("the boundary clips open on Velika njiva with GSA's line still to confirm", () => {
    for (const id of ['review', 'precision', 'mid_drag', 'recovery', 'consequences'] as const) {
      expect(moment(id).route).toBe('review/field_river')
      expect(item(id, 'field_river')?.detail).toBe('river_needs_split')
    }
    expect(moment('review').split).toBeUndefined()
    expect(moment('precision').split).toBe('edit')
    expect(moment('consequences').split).toBe('effects')
  })

  it('the undone and held clips are lines he could have pulled, each unlike the plain editor', () => {
    const river = SCENARIOS.second_year.fields.find((f) => f.id === 'river')!
    const undone = splitSeed(moment('recovery').split ?? null)!
    const held = splitSeed(moment('mid_drag').split ?? null)!
    for (const s of [undone.draft, ...undone.future, held.draft]) {
      expect(shapeProblem(river.polygon, s.line, river.areaHa)).toBeNull()
      expect(s.line).not.toEqual(undone.past[0].line)
    }
    expect(undone.past).toHaveLength(1)
    expect(undone.future).toHaveLength(1)
    // The bend under his finger sits on the edge the photo shows; the rest of the line doesn't yet.
    const edge = river.signal!.kind === 'satellite_difference' ? river.signal!.edge : []
    expect(followsEdge([held.draft.line[held.held!]], edge)).toBe(true)
    expect(followsEdge(held.draft.line, edge)).toBe(false)
    expect(splitSeed('edit')).toBeUndefined()
  })

  it('the road clip opens with the road unanswered and the tree line field split 1.08 and 1.32', () => {
    expect(item('changes', 'field_road')?.detail).toBe('road_unanswered')
    expect(item('changes', 'field_river')?.detail).toBe('river_split_done')
    expect(derive(moment('changes').state).farm.fields.crops).toEqual(expect.arrayContaining([{ crop: 'sunflower', ha: 1.08 }]))
  })

  it('the herd clip opens on Animals with the herd unanswered', () => {
    expect(moment('animals').route).toBe('apply/step-animals')
    expect(item('animals', 'herd')?.detail).toBe('herd_unanswered')
  })

  it("the service clips: Dedovina to send, then in Jelena's queue", () => {
    expect(item('service_milan', 'field_upper')?.detail).toBe('inherit_unanswered')
    const milan = (id: 'service_jelena' | 'service_refer') => advisorQueue(moment(id).state).find((c) => c.id === 'milan_dedovina')
    expect(milan('service_jelena')?.state).toBe('assigned')
    expect(moment('service_jelena').route).toBe('queue/milan_dedovina')
    expect(item('service_upload', 'field_upper')?.detail).toBe('inherit_jelena_asks')
    expect(milan('service_refer')).toMatchObject({ state: 'assigned', reply: 'Inheritance decision.jpg' })
    expect(item('service_outcome', 'field_upper')?.detail).toBe('inherit_settled')
  })

  it('the readiness clip starts with everything left', () => {
    expect(outstanding(derive(moment('readiness').state).report).left).toBeGreaterThan(2)
  })
})

describe('submitting moments', () => {
  it('ready with two warnings, then the last check over the same Summary', () => {
    for (const id of ['ready_warnings', 'before_submit'] as const) {
      const d = derive(moment(id).state)
      expect(d.report.verdict).toBe('ready')
      expect([...d.report.look].sort()).toEqual(['added_warned', 'field_road'])
      expect(d.report.waiting).toEqual([])
    }
    expect(moment('before_submit').submit).toBe('before')
    expect(moment('before_submit').state.answers.declarationsSigned).toBe(true)
  })
})

describe('drawing moments', () => {
  const ctx = drawContext(SCENARIOS.second_year, [])
  const f = (id: Parameters<typeof moment>[0]) => moment(id).field!

  it('open adding a field, after Land, at its first step', () => {
    expect(moment('add_field').route).toBe('field/new')
    expect(f('add_field').stage).toBe('place')
  })
  it('the farmland taken whole: its outline is there, its name and crop are not', () => {
    expect(f('take_farmland')).toEqual({ stage: 'details', landId: 'block_5' })
  })
  it('sides and area: two good corners, the cross where a good third goes', () => {
    const d = f('draw_live')
    expect(d.corners).toHaveLength(2)
    expect(cornerProblem(d.corners!, d.cross!, ctx)).toBeNull()
  })
  it('red outside the farmland: three corners, the cross off it', () => {
    const d = f('draw_outside')
    expect(d.corners).toHaveLength(3)
    expect(cornerProblem(d.corners!, d.cross!, ctx)).toBe('outside_farmland')
  })
  it('finish: the cross back on the first corner, ready to close', () => {
    const d = f('draw_finish')
    expect(d.cross).toEqual(d.corners![0])
    expect(drawIssues(d.corners!, ctx)).toEqual([])
    expect(f('draw_lost').lost).toBe(true)
  })
  it("the neighbour's overlap: a whole shape, 0.06 ha claimed twice, nothing blocking", () => {
    const d = f('overlap_neighbour')
    expect(outlineProblem(d.corners!, ctx)).toBeNull()
    expect(drawIssues(d.corners!, ctx)).toEqual([{ kind: 'neighbour', ha: 0.06 }])
  })
})
