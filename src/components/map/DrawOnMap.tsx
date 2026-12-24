import Feature from 'ol/Feature'
import Overlay from 'ol/Overlay'
import DoubleClickZoom from 'ol/interaction/DoubleClickZoom'
import type Geometry from 'ol/geom/Geometry'
import LineString from 'ol/geom/LineString'
import OlPolygon from 'ol/geom/Polygon'
import { Style } from 'ol/style'
import { boundingExtent, intersects } from 'ol/extent'
import { useEffect, useRef, useState } from 'react'
import { drawField as t, formatHa } from '../../copy/en'
import type { Point, Polygon } from '../../data/scenarios'
import { edgeM, midpoints, overlaps } from '../../logic/drawing'
import { pointInPolygon } from '../../logic/geometry'
import { drawStyle, hatch, type MapRole } from '../../ui/mapStyles'
import type { FieldDraw } from '../DrawTool'
import { Icon } from '../../ui/Icon'
import { isDoubleTap } from './doubleTap'
import { createLoupe } from './loupe'
import { inside, LABEL, labelPill, type FarmMap } from './olFarm'

const round = (p: Point): Point => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 })
/** An edge shorter than this has no room for its length on the photo. */
const LABEL_MIN_M = 25

/**
 * The field he draws, on the photo. While drawing: a cross where the next corner goes (the middle of the map,
 * or the mouse pointer), a dashed line to it from his last corner and back to his first, the live area inside
 * and the length of every edge. Every corner has a handle, and so has the middle of every edge: pulling that
 * one adds a corner there. Handles catch the press, so one finger elsewhere still moves the map.
 */
export function DrawOnMap({ fm, d, fields, lost: startLost }: { fm: FarmMap; d: FieldDraw; fields: Polygon[]; lost?: boolean }) {
  const latest = useRef(d)
  latest.current = d
  const chips = useRef<Overlay[]>([])
  const crossEl = useRef<Overlay | null>(null)
  const handles = useRef<Overlay[]>([])
  const key = JSON.stringify([d.corners, d.closed, d.cross, d.mark])

  // Where the next corner would go, under the mouse. A finger places it where it taps, so there is no cross.
  useEffect(() => {
    let mouse: number[] | null = null
    // A cross placed for a recording stays until the mouse first moves over the map.
    let pinned = !!latest.current.cross
    const update = () => {
      if (latest.current.closed) return latest.current.setCross(null)
      if (!mouse) return pinned ? undefined : latest.current.setCross(null)
      const c = fm.map.getCoordinateFromPixel(mouse)
      if (c) latest.current.setCross(round(fm.point(c)))
    }
    const view = fm.map.getView()
    view.on('change:center', update)
    view.on('change:resolution', update)
    fm.map.on('change:size', update)
    const vp = fm.map.getViewport()
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons) return
      const r = vp.getBoundingClientRect()
      mouse = [e.clientX - r.left, e.clientY - r.top]
      pinned = false
      update()
    }
    const leave = () => {
      pinned = false
      mouse = null
      update()
    }
    vp.addEventListener('pointermove', move)
    vp.addEventListener('pointerleave', leave)
    // A click or a tap is a corner where he pressed; on his first corner it closes the field.
    const click = (e: { coordinate: number[] }) => {
      if (latest.current.closed) return
      latest.current.add(round(fm.point(e.coordinate)))
    }
    // Corners placed one after another are corners, never a double click that zooms; and with no wait for one.
    const zooms = fm.map.getInteractions().getArray().filter((i): i is DoubleClickZoom => i instanceof DoubleClickZoom)
    zooms.forEach((z) => z.setActive(false))
    fm.map.on('click', click)
    update()
    return () => {
      view.un('change:center', update)
      view.un('change:resolution', update)
      fm.map.un('change:size', update)
      vp.removeEventListener('pointermove', move)
      vp.removeEventListener('pointerleave', leave)
      fm.map.un('click', click)
      zooms.forEach((z) => z.setActive(true))
      if (!pinned) latest.current.setCross(null)
    }
  }, [fm, d.closed])

  // The cross: a mark that never catches a press.
  useEffect(() => {
    const el = document.createElement('div')
    el.className = 'map-cross'
    el.setAttribute('aria-hidden', 'true')
    const o = new Overlay({ element: el, positioning: 'center-center', stopEvent: false })
    fm.map.addOverlay(o)
    crossEl.current = o
    return () => {
      fm.map.removeOverlay(o)
      crossEl.current = null
    }
  }, [fm])

  // The shape, the lines and the chips, redrawn whenever the corners or the cross move.
  useEffect(() => {
    const cur = latest.current
    fm.extra.clear()
    chips.current.forEach((o) => fm.map.removeOverlay(o))
    chips.current = []
    const add = (geom: Geometry, style: Style[], role: MapRole = 'draft') => {
      const f = new Feature<Geometry>(geom)
      f.setStyle(style)
      f.set('role', role)
      fm.extra.addFeature(f)
    }
    const chip = (at: Point, text: string, kind: string, offset = [0, 0]) => {
      const el = labelPill(text, kind === 'edge' ? LABEL.edge : LABEL.area)
      el.dataset.kind = kind
      const o = new Overlay({ element: el, position: fm.coord(at), positioning: 'center-center', offset, stopEvent: false })
      fm.map.addOverlay(o)
      chips.current.push(o)
    }
    /** An edge's length, outside the field, beside the middle of its edge, so the handle there stays free to grab. */
    const length = (a: Point, b: Point) => {
      if (edgeM(a, b) < LABEL_MIN_M) return
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const n = { x: (b.y - a.y) / edgeM(a, b), y: -(b.x - a.x) / edgeM(a, b) }
      // The side away from the field: try a metre off the edge and take the one that isn't inside.
      const out = cur.preview.length >= 3 && pointInPolygon({ x: mid.x + n.x, y: mid.y + n.y }, cur.preview) ? { x: -n.x, y: -n.y } : n
      const from = fm.coord(mid)
      const to = fm.coord({ x: mid.x + out.x, y: mid.y + out.y })
      const k = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
      chip(mid, t.metres(edgeM(a, b)), 'edge', [((to[0] - from[0]) / k) * 34, (-(to[1] - from[1]) / k) * 22])
    }
    const { corners, closed, cross, preview, mark } = cur
    if (preview.length >= 3) {
      add(new OlPolygon(fm.ring(preview)), drawStyle('shape', mark))
      // Land he already declares, hatched where the drawing takes it.
      const clip = fm.ring(preview)[0]
      for (const f of fields) {
        if (!overlaps(preview, f)) continue
        const g = new Feature<Geometry>(new OlPolygon(fm.ring(f)))
        g.setStyle(overlapStyle(fm, clip))
        g.set('role', 'overlap')
        fm.extra.addFeature(g)
      }
    }
    const placed = closed ? [...corners, corners[0]] : corners
    if (placed.length >= 2) add(new LineString(placed.map(fm.coord)), drawStyle('path', mark))
    const live = !closed && cross && corners.length > 0
    if (live) {
      const to = cross.point
      add(new LineString([corners[corners.length - 1], to].map(fm.coord)), drawStyle('band', cur.crossProblem ? 'error' : mark))
      if (corners.length >= 2 && !cross.closes) add(new LineString([to, corners[0]].map(fm.coord)), drawStyle('band', 'ok'))
    }
    // How long each edge is, and the area inside, as he draws.
    for (let i = 0; i < placed.length - 1; i++) length(placed[i], placed[i + 1])
    if (live) length(corners[corners.length - 1], cross.point)
    if (preview.length >= 3) chip(inside(preview), formatHa(cur.areaHa), `area-${mark}`)

    const c = crossEl.current
    if (c) {
      c.setPosition(!closed && cross ? fm.coord(cross.point) : undefined)
      const el = c.getElement()!
      el.dataset.state = cur.crossProblem ? 'error' : cross?.closes ? 'closes' : cross?.snapped ? 'snapped' : 'ok'
    }
    handles.current.forEach((o) => {
      const i = o.get('i') as number
      // The handle he is pulling follows its corner, even while the others wait to be rebuilt.
      const drag = o.get('drag') as number | undefined
      const p = drag !== undefined ? corners[drag] : o.get('mid') ? midpoints(corners, closed)[i] : corners[i]
      if (p) o.setPosition(fm.coord(p))
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fm, key])
  useEffect(
    () => () => {
      fm.extra.clear()
      chips.current.forEach((o) => fm.map.removeOverlay(o))
    },
    [fm],
  )

  const loupe = useRef<ReturnType<typeof createLoupe> | null>(null)
  useEffect(() => {
    const l = createLoupe(fm.map, () => {
      const cur = latest.current
      const p = cur.selected !== null ? cur.corners[cur.selected] : null
      return p ? fm.map.getPixelFromCoordinate(fm.coord(p)) : null
    })
    loupe.current = l
    return () => l.destroy()
  }, [fm])

  // A handle on every corner and in the middle of every edge: real buttons, so they take focus and arrow keys.
  // They are rebuilt when a corner comes or goes, but never mid-drag, or the handle under his finger would vanish.
  const shapeNow = `${d.corners.length}:${d.closed}`
  const dragging = useRef(false)
  const [shape, setShape] = useState(shapeNow)
  useEffect(() => {
    if (!dragging.current) setShape(shapeNow)
  }, [shapeNow])
  useEffect(() => {
    const cur = latest.current
    const at = (e: PointerEvent) => round(fm.point(fm.map.getEventCoordinate(e)))
    const finger = (e: PointerEvent) => {
      const r = fm.map.getViewport().getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const make = (i: number, mid: boolean) => {
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'map-handle'
      if (mid) el.dataset.mid = ''
      else el.dataset.vertex = ''
      el.setAttribute('aria-label', mid ? t.midLabel(i + 1) : `${t.cornerLabel(i + 1)}. ${t.keys}`)
      let corner: number | null = null
      const o = new Overlay({ element: el, positioning: 'center-center', stopEvent: true })
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        e.stopPropagation()
        const c = latest.current
        // A press on his first corner closes the field at once, as soon as it has three.
        if (!mid && !c.closed && i === 0 && c.corners.length >= 3) {
          c.close()
          return
        }
        // A second press soon after the first takes the corner out; there is no button for it.
        if (!mid && isDoubleTap(el, e)) {
          c.drop(i)
          return
        }
        el.setPointerCapture(e.pointerId)
        el.dataset.dragging = ''
        dragging.current = true
        fm.map.getViewport().toggleAttribute('data-pulling', true)
        if (mid) corner = latest.current.insert(i, at(e))
        else {
          corner = i
          latest.current.remember()
          latest.current.setSelected(i)
          el.focus({ preventScroll: true })
        }
      })
      el.addEventListener('pointermove', (e) => {
        if (corner === null) return
        o.set('drag', corner)
        latest.current.move(corner, at(e))
        loupe.current?.show(finger(e), e.pointerType === 'touch')
      })
      const stop = () => {
        loupe.current?.hide()
        if (corner !== null) latest.current.letGo()
        corner = null
        o.unset('drag')
        delete el.dataset.dragging
        dragging.current = false
        fm.map.getViewport().toggleAttribute('data-pulling', false)
        const c = latest.current
        setShape(`${c.corners.length}:${c.closed}`)
      }
      el.addEventListener('pointerup', stop)
      el.addEventListener('pointercancel', stop)
      if (!mid) {
        el.addEventListener('focus', () => latest.current.setSelected(i))
        el.addEventListener('keydown', (e) => {
          if (latest.current.nudge(i, e.key, e.shiftKey)) {
            e.preventDefault()
            e.stopPropagation()
          }
        })
      }
      o.set('i', i)
      o.set('mid', mid)
      fm.map.addOverlay(o)
      o.setPosition(fm.coord(mid ? midpoints(cur.corners, cur.closed)[i] : cur.corners[i]))
      return o
    }
    // Middles first, so a corner always sits on top where they come close.
    handles.current = [...midpoints(cur.corners, cur.closed).map((_, i) => make(i, true)), ...cur.corners.map((_, i) => make(i, false))]
    return () => {
      handles.current.forEach((o) => fm.map.removeOverlay(o))
      handles.current = []
    }
  }, [fm, shape])

  useEffect(() => {
    handles.current.forEach((o) => o.getElement()?.toggleAttribute('data-selected', !o.get('mid') && o.get('i') === d.selected))
  }, [d.selected, shape])

  // From three corners, the first carries a ring: a tap on it closes the field.
  const finish = !d.closed && d.corners.length >= 3
  useEffect(() => {
    handles.current.forEach((o) => {
      const el = o.getElement()
      if (!el || o.get('mid') || o.get('i') !== 0) return
      el.toggleAttribute('data-finish', finish)
      el.setAttribute('aria-label', finish ? `${t.onFirst}. ${t.closeHere}` : `${t.cornerLabel(1)}. ${t.keys}`)
    })
  }, [finish, shape])

  // Lost: none of his drawing is in view. One button on the map fits it back in (FAO tested this with farmers).
  const { lost } = d
  const drawingExtent = () => {
    const c = latest.current.corners
    return c.length ? boundingExtent(c.map(fm.coord)) : null
  }
  useEffect(() => {
    const view = fm.map.getView()
    const check = () => {
      const e = drawingExtent()
      const size = fm.map.getSize()
      latest.current.setLost(!!e && !!size && !intersects(e, view.calculateExtent(size)))
    }
    view.on('change:center', check)
    view.on('change:resolution', check)
    check()
    return () => {
      view.un('change:center', check)
      view.un('change:resolution', check)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fm, d.corners.length])
  // A recording of getting lost starts with the map moved well away from his drawing.
  useEffect(() => {
    if (!startLost) return
    const id = window.setTimeout(() => {
      const c = latest.current.corners
      if (!c.length) return
      const far = c.reduce((m, p) => ({ x: Math.max(m.x, p.x), y: Math.min(m.y, p.y) }), { x: -Infinity, y: Infinity })
      fm.map.getView().setCenter(fm.coord({ x: far.x + 260, y: far.y - 260 }))
    }, 400)
    return () => window.clearTimeout(id)
  }, [fm, startLost])

  // A message at the bottom of the map would cover a corner he is placing there, so it moves to the top.
  const pressed = useRef<number | null>(null)
  useEffect(() => {
    const frame = fm.map.getTargetElement()?.closest('.map-frame')
    const cur = latest.current
    const at = cur.selected !== null ? cur.corners[cur.selected] : (cur.cross?.point ?? null)
    const y = at ? fm.map.getPixelFromCoordinate(fm.coord(at))?.[1] : pressed.current
    const h = fm.map.getSize()?.[1] ?? 0
    frame?.toggleAttribute('data-low', y !== null && y !== undefined && y > h * 0.5)
  }, [fm, key, d.selected, d.stopped])
  useEffect(() => {
    const down = (e: PointerEvent) => (pressed.current = e.clientY - fm.map.getViewport().getBoundingClientRect().top)
    const vp = fm.map.getViewport()
    vp.addEventListener('pointerdown', down, true)
    return () => vp.removeEventListener('pointerdown', down, true)
  }, [fm])

  // Asked about an overlap: the whole field comes into view, clear of the tools.
  const asking = d.sharedHa > 0 && !d.overlap
  useEffect(() => {
    if (!asking) return
    const id = window.setTimeout(() => {
      const e = drawingExtent()
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (e) fm.map.getView().fit(e, { padding: [56, 64, 150, 64], maxZoom: 18.5, duration: reduce ? undefined : 450, size: fm.map.getSize() })
    }, 250)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fm, asking])

  if (!lost) return null
  return (
    <button
      type="button"
      className="map-back-drawing"
      onClick={() => {
        const e = drawingExtent()
        if (!e) return
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        fm.map.getView().fit(e, { padding: [64, 48, 140, 48], maxZoom: 18.5, duration: reduce ? undefined : 450, size: fm.map.getSize() })
      }}
    >
      <Icon name="locate" size="sm" />
      {t.backToDrawing}
    </button>
  )
}

/** A field he already declares, hatched only where the drawing covers it. */
function overlapStyle(fm: FarmMap, clip: number[][]) {
  return new Style({
    renderer: (coords, state) => {
      const ctx = state.context
      const k = state.pixelRatio
      const ring = (coords as number[][][])[0]
      ctx.save()
      ctx.beginPath()
      clip.forEach((c, i) => {
        const [x, y] = fm.map.getPixelFromCoordinate(c).map((v) => v * k)
        if (i) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
      })
      ctx.closePath()
      ctx.clip()
      ctx.beginPath()
      ring.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.closePath()
      ctx.fillStyle = hatch()
      ctx.fill()
      ctx.restore()
    },
  })
}
