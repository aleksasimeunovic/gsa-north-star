import type OlMap from 'ol/Map'
import { LABEL } from './olFarm'

const SIZE = 132
const ZOOM = 2
/** How far above the finger the loupe floats, so the finger never covers it. */
const LIFT = 96

/**
 * A magnifier for the point he drags: a finger covers exactly the spot he is placing, and a handle under a
 * mouse covers the edge he is following. The loupe shows that spot twice as large, with a mark at the point.
 * Above a finger; up and to the side of a mouse pointer, so it never sits where he is heading. Drawn from the
 * map's own canvases, so it shows the photo, his field and the line as they are at that moment.
 */
export function createLoupe(map: OlMap, pointAt: () => number[] | null) {
  const viewport = map.getViewport()
  const el = document.createElement('div')
  el.className = 'map-loupe'
  el.setAttribute('aria-hidden', 'true')
  const canvas = document.createElement('canvas')
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = canvas.height = SIZE * dpr
  el.appendChild(canvas)
  viewport.appendChild(el)
  const ctx = canvas.getContext('2d')
  let finger: number[] | null = null
  let touch = true
  // Which place it floats in, kept while it covers nothing that matters, so it doesn't jump about.
  let place = 0

  /** Above a finger, or above and to a side: the first place that leaves the live areas readable. */
  const placeFor = (fx: number, fy: number, w: number, h: number) => {
    const at = [0, -1, 1].map((k) => {
      const l = Math.min(Math.max(fx - SIZE / 2 + k * (SIZE / 2 + 44), 8), w - SIZE - 8)
      const y = fy - LIFT - SIZE / 2 + Math.abs(k) * 28
      return { l, t: Math.min(y < 8 ? fy + LIFT - SIZE / 2 : y, h - SIZE - 8) }
    })
    const o = viewport.getBoundingClientRect()
    const areas = [...viewport.querySelectorAll<HTMLElement>(`.map-chip[data-rank='${LABEL.area}']:not([hidden]):not([data-clash])`)].map((c) => c.getBoundingClientRect())
    const covers = ({ l, t }: { l: number; t: number }) =>
      areas.reduce((n, r) => n + Math.max(0, Math.min(l + SIZE, r.right - o.left) - Math.max(l, r.left - o.left)) * Math.max(0, Math.min(t + SIZE, r.bottom - o.top) - Math.max(t, r.top - o.top)), 0)
    const cost = at.map(covers)
    if (cost[place] > 0) place = cost.indexOf(Math.min(...cost))
    return at[place]
  }

  const draw = () => {
    const point = finger && pointAt()
    if (!finger || !point || !ctx) return
    const [px, py] = point
    const w = viewport.clientWidth
    const h = viewport.clientHeight
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    // Every layer's canvas, in order: the photo, then his field, the line and the labels.
    const span = SIZE / ZOOM
    viewport.querySelectorAll<HTMLCanvasElement>('.ol-layer canvas, canvas.ol-layer').forEach((c) => {
      if (!c.width || c === canvas) return
      const sx = c.width / w
      const sy = c.height / h
      try {
        ctx.drawImage(c, (px - span / 2) * sx, (py - span / 2) * sy, span * sx, span * sy, 0, 0, canvas.width, canvas.height)
      } catch {
        // A canvas that can't be drawn just leaves the loupe without it.
      }
    })
    // The point itself is marked by the loupe's own centre dot (CSS), drawn like its handle.
    // Above the finger; below it if the finger is near the top of the map.
    const [fx, fy] = finger
    // A mouse: beside the pointer, on whichever side has room.
    const side = fx + 36 + SIZE > w - 8 ? fx - 36 - SIZE : fx + 36
    const spot = touch ? placeFor(fx, fy, w, h) : null
    const left = spot ? spot.l : side
    const top = spot ? spot.t : Math.min(fy - 56 - SIZE / 2 < 8 ? fy + 56 - SIZE / 2 : fy - 56 - SIZE / 2, h - SIZE - 8)
    el.style.transform = `translate(${left}px, ${top}px)`
  }
  map.on('postrender', draw)

  return {
    /** Where his finger is, in map pixels; the loupe shows the point he moves, wherever it lands. */
    show: (at: number[], byTouch = true) => {
      finger = at
      touch = byTouch
      el.dataset.on = ''
      draw()
    },
    hide: () => {
      finger = null
      place = 0
      delete el.dataset.on
    },
    destroy: () => {
      map.un('postrender', draw)
      el.remove()
    },
  }
}
