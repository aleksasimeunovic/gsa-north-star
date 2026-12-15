import { describe, expect, it } from 'vitest'
import { derive } from './derive'
import { advisorQueue } from './advisor'
import { moment, MOMENTS } from './moments'
import { outstanding } from './readiness'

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
    for (const id of ['review', 'precision', 'recovery', 'consequences'] as const) {
      expect(moment(id).route).toBe('review/field_river')
      expect(item(id, 'field_river')?.detail).toBe('river_needs_split')
    }
    expect(moment('review').split).toBeUndefined()
    expect(moment('precision').split).toBe('edit')
    expect(moment('consequences').split).toBe('effects')
  })

  it('the road clip opens with the road unanswered and the tree line field split 1.08 and 1.32', () => {
    expect(item('changes', 'field_road')?.detail).toBe('road_unanswered')
    expect(item('changes', 'field_river')?.detail).toBe('river_split_done')
    expect(derive(moment('changes').state).farm.fields.crops).toEqual(expect.arrayContaining([{ crop: 'sunflower', ha: 1.08 }]))
  })

  it('the herd clip opens on Animals with the herd unanswered', () => {
    expect(moment('animals').route).toBe('welcome/step-animals')
    expect(item('animals', 'herd')?.detail).toBe('herd_unanswered')
  })

  it("the service clips: Dedovina to send, then in Jelena's queue", () => {
    expect(item('service_milan', 'field_upper')?.detail).toBe('inherit_unanswered')
    expect(advisorQueue(moment('service_jelena').state).map((c) => [c.id, c.state])).toEqual([['milan_dedovina', 'assigned']])
    expect(item('service_upload', 'field_upper')?.detail).toBe('inherit_jelena_asks')
    expect(advisorQueue(moment('service_refer').state)[0]).toMatchObject({ state: 'assigned', reply: 'Inheritance decision.jpg' })
    expect(item('service_outcome', 'field_upper')?.detail).toBe('inherit_settled')
  })

  it('the readiness clip starts with everything left', () => {
    expect(outstanding(derive(moment('readiness').state).report).left).toBeGreaterThan(2)
  })
})
