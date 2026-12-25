import 'ol/ol.css'
import Feature from 'ol/Feature'
import OlMap from 'ol/Map'
import Overlay from 'ol/Overlay'
import View from 'ol/View'
import Attribution from 'ol/control/Attribution'
import ScaleLine from 'ol/control/ScaleLine'
import Zoom from 'ol/control/Zoom'
import { focusWithTabindex } from 'ol/events/condition'
import { boundingExtent, buffer, intersects } from 'ol/extent'
import type Geometry from 'ol/geom/Geometry'
import LineString from 'ol/geom/LineString'
import OlPolygon from 'ol/geom/Polygon'
import { defaults as defaultInteractions } from 'ol/interaction/defaults'
import MouseWheelZoom from 'ol/interaction/MouseWheelZoom'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import XYZ from 'ol/source/XYZ'
import { en, formatDate, formatHa, map as copy } from '../../copy/en'
import type { FieldId, Point, Polygon, Scenario } from '../../data/scenarios'
import { bounds, boxTouches, centroid, pointInPolygon, topEdgeAt } from '../../logic/geometry'
import { fromMercator, toMercator } from '../../logic/geo'
import { Style } from 'ol/style'
import { hatch, mapStyle, type MapRole } from '../../ui/mapStyles'

// The satellite photo. Esri World Imagery needs no key; the attribution stays on the map.
const IMAGERY = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'

export interface FarmMapOptions {
  /** He can move around it: pan, zoom, keyboard. Off for the still preview on a card. */
  interactive: boolean
  /** The field in question, drawn strongest with what changed; his other fields faint. */
  focus?: FieldId
  /** Draw only these fields. */
  only?: FieldId[]
  /** Someone else's parcel, shown alone and framed. */
  parcel?: Polygon
  /** Fields he added this year, drawn and named like the rest. */
  added?: { id: string; polygon: Polygon; name: string; yard?: Polygon }[]
  /** A place in question that isn't a field yet (the parcel he bought): outlined, named, and framed. */
  /** He is working on, or gave, his own outline of the road: GSA's strip isn't drawn. */
  ownStrip?: boolean
  roadStrip?: { polygon: Polygon; ha: number }
  spot?: { polygon: Polygon; label: string; yard?: { polygon: Polygon; label: string; settled?: boolean }; above?: boolean }
  /** Fields a measure covers: drawn bright and named, his other fields faint. */
  highlight?: { polygon: Polygon; label: string }[]
  /** Registered farmland he can put a field on, outlined and named so he can tap it. */
  lands?: { id: string; polygon: Polygon; label: string }[]
  /** Leave this added field out: it is the one being changed. */
  skip?: string
  /** The river field once he has split it: drawn on every map instead of the flag. */
  done?: { line: Point[]; parts: { polygon: Polygon; label: string }[] }
  /** Tools float over the bottom of the map, so his field is framed above them. */
  docked?: boolean
  /** Frame this land instead (where he draws a field). */
  frame?: Polygon[]
  /** A field a neighbour declares, thin and faint, named when he points at it. */
  neighbour?: Polygon
  /** He has moved away from the field in question, or come back to it. */
  onAway?: (away: boolean) => void
  /** None of the field in question is on screen any more, or it is again. */
  onLost?: (lost: boolean) => void
}

export type FarmMap = ReturnType<typeof createFarmMap>

/**
 * His field where it goes past the registered farmland, hatched (land in question: the land registry checks
 * it). Drawn by clipping his field to everything outside the farmland, so only that sliver shows.
 */
export function outsideStyle(map: OlMap, land: number[][], colour?: string) {
  return new Style({
    renderer: (coords, state) => {
      const ctx = state.context
      const ring = (coords as number[][][])[0]
      const k = state.pixelRatio
      const px = land.map((c) => map.getPixelFromCoordinate(c).map((v) => v * k))
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height)
      px.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.closePath()
      ctx.clip('evenodd')
      ctx.beginPath()
      ring.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.closePath()
      ctx.fillStyle = colour ?? hatch()
      ctx.fill()
      ctx.restore()
    },
  })
}

/** What matters most keeps its place when labels meet: what is asked about, sizes, lengths, then names. */
export const LABEL = { asked: 4, area: 3, edge: 2, name: 1 }

export function labelPill(text: string, rank: number): HTMLDivElement {
  const el = document.createElement('div')
  el.className = 'map-chip'
  el.dataset.rank = String(rank)
  el.textContent = text
  return el
}

/** A point that is always inside the shape, even a bent one, for its size. */
export function inside(poly: Polygon): Point {
  const ring = [...poly, poly[0]].map((p) => [p.x, p.y])
  const [x, y] = new OlPolygon([ring]).getInteriorPoint().getCoordinates()
  const c = centroid(poly)
  return pointInPolygon(c, poly) ? c : { x, y }
}

/**
 * Hides every label that touches a more important one, or the map's own buttons. `keepClear`: the land he is asked
 * about, in the viewport's pixels, which no field's name may cover.
 */
function arrangeLabels(viewport: HTMLElement, keepClear: Polygon[]) {
  const o = viewport.getBoundingClientRect()
  const box = (el: Element, pad: number) => {
    const r = el.getBoundingClientRect()
    return { l: r.left - pad, r: r.right + pad, t: r.top - pad, b: r.bottom + pad, w: r.width }
  }
  const taken = [...viewport.querySelectorAll('.ol-zoom')].map((el) => box(el, 2))
  const all = [...viewport.querySelectorAll<HTMLElement>('.map-chip:not([hidden])')]
    .map((el) => ({ el, rank: Number(el.dataset.rank ?? LABEL.area), b: box(el, 2) }))
    .filter((x) => x.b.w > 4)
    .sort((x, y) => y.rank - x.rank)
  const clash = all.map((x) => {
    const own = { l: x.b.l - o.left, r: x.b.r - o.left, t: x.b.t - o.top, b: x.b.b - o.top }
    const hit = taken.some((t) => x.b.l < t.r && x.b.r > t.l && x.b.t < t.b && x.b.b > t.t) || (x.rank === LABEL.name && keepClear.some((p) => boxTouches(own, p)))
    if (!hit) taken.push(x.b)
    return hit
  })
  all.forEach((x, i) => x.el.toggleAttribute('data-clash', clash[i]))
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * His fields on the real satellite photo near Bečanj. Scenario shapes are in local metres; they are
 * placed on the photo here and read back in metres, so areas and rules never depend on the map.
 */
export function createFarmMap(target: HTMLElement, s: Scenario, opts: FarmMapOptions) {
  const coord = (p: Point) => toMercator(p, s.place)
  const ring = (p: Polygon) => [[...p.map(coord), coord(p[0])]]
  const point = (c: number[]): Point => fromMercator(c, s.place)

  const shapes = new VectorSource()
  const extra = new VectorSource()
  const flagged = new VectorSource()

  const shape = (poly: Polygon, role: MapRole, into = shapes) => {
    const f = new Feature<Geometry>(new OlPolygon(ring(poly)))
    f.setStyle(mapStyle(role))
    f.set('role', role)
    into.addFeature(f)
    return f
  }
  /** One pill on the photo, the same for every label. It never catches a press. */
  const chips: Overlay[] = []
  const chip = (at: Point, text: string, rank: number = LABEL.area, above = false) => {
    const o = new Overlay({ element: labelPill(text, rank), position: coord(at), positioning: above ? 'bottom-center' : 'center-center', stopEvent: false })
    chips.push(o)
    return o
  }
  /** Its name, just above its top edge, so the inside stays clear for what changed and the split areas. */
  const name = (poly: Polygon, text: string) => {
    const c = centroid(poly)
    // Above the highest point of the edge across the name's width, so a slanted edge never runs through it.
    const tops = [-40, -20, 0, 20, 40].map((dx) => topEdgeAt(poly, c.x + dx)).filter(Number.isFinite)
    chip({ x: c.x, y: Math.min(...tops) - 4 }, text, LABEL.name, true)
  }

  const focused = opts.focus ? s.fields.find((f) => f.id === opts.focus) : undefined
  const fields = opts.parcel ? [] : opts.only ? s.fields.filter((f) => opts.only!.includes(f.id)) : s.fields
  if (opts.parcel) shape(opts.parcel, 'field')

  let focusShape: Feature<Geometry> | null = null
  for (const f of fields) {
    // With a place in question (a parcel, farmland to pick), his fields are only there for orientation.
    const lit = !!opts.highlight?.some((h) => h.polygon === f.polygon)
    const strong = (!focused && !opts.spot && !opts.lands?.length && !opts.highlight?.length) || f.id === focused?.id || lit
    const drawn = shape(f.polygon, lit ? 'lit' : strong ? 'field' : 'faint')
    if (f.id === focused?.id) focusShape = drawn
    // On a still preview only the field in question is named; on a map he moves around, every field is.
    if (strong || (opts.interactive && !opts.highlight?.length)) name(f.polygon, en.fields[f.id])
  }

  for (const f of opts.parcel ? [] : (opts.added ?? [])) {
    if (f.id === opts.skip) continue
    const strong = !focused && !opts.spot && !opts.lands?.length && !opts.highlight?.length
    shape(f.polygon, strong ? 'field' : 'faint')
    // The yard he left out is hatched, like other land that doesn't count.
    if (f.yard) shape(f.yard, 'strip')
    if (strong || (opts.interactive && !opts.highlight?.length)) name(f.polygon, f.name)
  }
  if (opts.spot) {
    shape(opts.spot.polygon, 'spot')
    const yard = opts.spot.yard
    if (yard) {
      // The house in the middle keeps the parcel's name off it: the name goes above, the house says what it is.
      shape(yard.polygon, yard.settled ? 'strip' : 'flag')
      name(opts.spot.polygon, opts.spot.label)
      const b = bounds(yard.polygon)
      chip({ x: (b.minX + b.maxX) / 2, y: b.minY - 7 }, yard.label, LABEL.asked)
    } else if (opts.spot.above) name(opts.spot.polygon, opts.spot.label)
    else chip(inside(opts.spot.polygon), opts.spot.label)
  }
  // A whole field he chose is named above like any field; a part of one says which part on it.
  for (const h of opts.highlight ?? []) {
    if (s.fields.some((f) => f.polygon === h.polygon)) continue
    shape(h.polygon, 'lit')
    chip(inside(h.polygon), h.label, LABEL.name)
  }
  for (const l of opts.lands ?? []) {
    shape(l.polygon, 'land')
    if (l.label) chip(centroid(l.polygon), l.label)
  }
  // A neighbour's name only shows when he points at the field: it isn't his, so it stays quiet.
  let neighbourName: Overlay | null = null
  if (opts.neighbour) {
    shape(opts.neighbour, 'neighbour')
    neighbourName = chip(centroid(opts.neighbour), copy.neighbour, LABEL.name)
    neighbourName.getElement()!.hidden = true
  }

  // What changed, in place: the satellite flag, the road strip.
  const signal = focused?.signal
  const asked: Polygon[] = []
  let flagChip: Overlay | null = null
  if (signal?.kind === 'satellite_difference') {
    if (!opts.done) {
      shape(signal.flagPolygon, 'flag', flagged)
      flagChip = chip(centroid(signal.flagPolygon), copy.flag(formatDate(s.photoTaken)), LABEL.asked)
    }
  }
  if (opts.done && !opts.parcel && !opts.lands?.length) {
    const f = new Feature<Geometry>(new LineString(opts.done.line.map(coord)))
    f.setStyle(mapStyle(focused?.id === 'river' || !focused ? 'split' : 'faint'))
    f.set('role', 'field')
    shapes.addFeature(f)
    if (focused?.id === 'river') opts.done.parts.forEach((p) => chip(inside(p.polygon), p.label, LABEL.area))
  }
  if (signal?.kind === 'road_strip' && !opts.ownStrip) {
    // His own outline of the road, once he gave one; otherwise the land map's.
    const strip = opts.roadStrip ?? { polygon: signal.stripPolygon, ha: signal.stripHa }
    shape(strip.polygon, 'strip')
    asked.push(strip.polygon)
    const b = bounds(strip.polygon)
    // Its own label stands clear above it, so the strip itself is never covered.
    chip({ x: (b.minX + b.maxX) / 2, y: b.minY - 3 }, copy.strip(formatHa(strip.ha), formatDate(signal.seen)), LABEL.asked, true)
  }

  const extentOf = (polys: Polygon[]) => boundingExtent(polys.flat().map(coord))
  const all = [...s.fields.map((f) => f.polygon), ...(opts.added ?? []).map((f) => f.polygon), ...(s.bought ? [s.bought.polygon] : [])]
  const home = opts.frame?.length
    ? opts.frame
    : opts.parcel
    ? [opts.parcel]
    : opts.highlight?.length
    ? opts.highlight.map((h) => h.polygon)
    : opts.spot
      ? [opts.spot.polygon, ...(opts.lands ?? []).map((l) => l.polygon)]
      : opts.lands?.length
        ? [...s.fields.map((f) => f.polygon), ...opts.lands.map((l) => l.polygon)]
        : focused
        ? [focused.polygon]
        : fields.map((f) => f.polygon)

  const flagLayer = new VectorLayer({ source: flagged })
  const view = new View({
    maxZoom: 20,
    minZoom: 13,
    // He can look around, but not get lost: the view stays within a few kilometres of the farm.
    extent: buffer(extentOf(all), 3000),
    constrainOnlyCenter: true,
  })
  const map = new OlMap({
    target,
    layers: [
      new TileLayer({ source: new XYZ({ url: IMAGERY, maxZoom: 18, attributions: copy.imagery, crossOrigin: 'anonymous' }) }),
      new VectorLayer({ source: shapes }),
      flagLayer,
      new VectorLayer({ source: extra }),
    ],
    view,
    controls: opts.interactive
      ? [new Zoom({ zoomInTipLabel: copy.zoomIn, zoomOutTipLabel: copy.zoomOut }), new ScaleLine({ units: 'metric', minWidth: 48 }), new Attribution({ collapsible: false })]
      : [new Attribution({ collapsible: false })],
    // The map turns only with north up, so "top" and "bottom" of a field mean what he sees.
    // The wheel zooms only once the map has focus, so scrolling the page never gets stuck on it.
    interactions: opts.interactive
      ? defaultInteractions({ altShiftDragRotate: false, pinchRotate: false, mouseWheelZoom: false }).extend([new MouseWheelZoom({ condition: focusWithTabindex })])
      : [],
  })

  // An edge he drew past the registered farmland stays marked on every map until the land registry checks it.
  if (focused?.claimedHa !== undefined && focused.land && !opts.parcel) {
    const veil = new Feature<Geometry>(new OlPolygon(ring(focused.polygon)))
    veil.setStyle(outsideStyle(map, focused.land.map(coord)))
    shapes.addFeature(veil)
  }
  chips.forEach((o) => map.addOverlay(o))
  map.getTargetElement()
    .querySelectorAll<HTMLButtonElement>('.ol-zoom button')
    .forEach((b) => b.setAttribute('aria-label', b.title))
  // Labels never sit on each other: whenever the map draws, the less important of two that touch hides.
  let arranging = 0
  map.on('postrender', () => {
    if (arranging) return
    arranging = requestAnimationFrame(() => {
      arranging = 0
      arrangeLabels(
        map.getViewport(),
        asked.map((p) => p.map((q) => map.getPixelFromCoordinate(coord(q))).filter(Boolean).map(([x, y]) => ({ x, y }))),
      )
    })
  })
  if (neighbourName && opts.interactive) {
    const area = new OlPolygon(ring(opts.neighbour!))
    const point = (e: { coordinate: number[]; dragging?: boolean }) => {
      if (e.dragging) return
      const el = neighbourName!.getElement()!
      const on = area.intersectsCoordinate(e.coordinate)
      if (el.hidden === !on) return
      el.hidden = !on
      map.render()
    }
    map.on('pointermove', point)
    map.on('click', point)
  }
  // Until the photo has drawn once, the map shimmers instead of sitting black.
  map.once('rendercomplete', () => target.setAttribute('data-ready', ''))

  // A short map (a phone, or a tablet answering a question) needs less padding, or the field ends up tiny.
  const small = Math.min(target.clientWidth, target.clientHeight || target.clientWidth) < 640
  const edge = small ? 28 : 56
  // Clear of the zoom buttons on the left, and of the tools floating over the bottom while they are there.
  let docked = !!opts.docked
  const paddingNow = () => (opts.interactive ? [edge + 12, small ? 24 : edge, docked ? edge + 76 : edge + 12, small ? 64 : edge] : [40, 24, 28, 24])
  // Until he moves the map himself, it keeps his field framed when its size changes (the panel beside it grows and shrinks).
  let framing = false
  let moved = false
  let away = false
  const setAway = (v: boolean) => {
    if (v !== away) opts.onAway?.(v)
    away = v
  }
  // The map's own size changing (the panel beside it grows, a phone's map gets taller) isn't him moving it.
  let sizeKey = ''
  const sizeNow = () => (map.getSize() ?? []).join('x')
  const onMove = () => {
    if (framing || sizeNow() !== sizeKey) return
    moved = true
    setAway(true)
  }
  let lost = false
  const checkLost = () => {
    const size = map.getSize()
    if (!size || !size[0] || !size[1] || !view.getCenter() || !view.getResolution()) return
    const v = !intersects(extentOf(home), view.calculateExtent(size))
    if (v !== lost) opts.onLost?.(v)
    lost = v
  }
  for (const what of ['change:center', 'change:resolution'] as const) {
    view.on(what, onMove)
    view.on(what, checkLost)
  }
  const fit = (polys: Polygon[], animate: boolean) => {
    // A framing still under way was worked out for the old size: it stops, or it would win.
    view.cancelAnimations()
    framing = true
    sizeKey = sizeNow()
    view.fit(extentOf(polys), {
      padding: paddingNow(),
      // The map's size as it is now: the view's own copy can be a frame behind when the map has just grown.
      size: map.getSize(),
      maxZoom: 18.5,
      duration: animate && !reducedMotion() ? 450 : undefined,
      callback: () => {
        framing = false
        moved = false
      },
    })
  }
  // A map inside something closed has no size yet: frame his fields the first time it gets one.
  const frameOnce = () => {
    const size = map.getSize()
    if (size && size[0] > 0 && size[1] > 0) fit(home, false)
    else map.once('change:size', frameOnce)
  }
  frameOnce()
  map.on('change:size', () => {
    const size = map.getSize()
    if (!moved && size && size[0] > 0 && size[1] > 0) fit(home, false)
    else sizeKey = sizeNow()
  })

  return {
    map,
    shapes,
    extra,
    coord,
    ring,
    point,
    /** While he moves its edge, the field in question is drawn by the tool instead. */
    hideFocus: (hide: boolean) => focusShape?.setStyle(hide ? [] : mapStyle('field')),
    /** Shows or hides what the photo flagged, so he can compare it with his field. */
    showFlag: (on: boolean) => {
      flagChip?.getElement()?.toggleAttribute('hidden', !on)
      // A short fade, so the two views read as one photo with and without the flag.
      if (reducedMotion()) {
        flagLayer.setVisible(on)
        return
      }
      flagLayer.setVisible(true)
      const from = flagLayer.getOpacity()
      const to = on ? 1 : 0
      const start = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / 200)
        flagLayer.setOpacity(from + (to - from) * t)
        if (t < 1) requestAnimationFrame(step)
        else flagLayer.setVisible(on)
      }
      requestAnimationFrame(step)
    },
    /** Tools came onto the map or left it: his field is framed in the room that leaves, unless he moved the map. */
    setDocked: (on: boolean) => {
      if (on === docked) return
      docked = on
      if (!moved) fit(home, true)
    },
    /** Back to the field in question (or the fields shown). */
    fitHome: (animate = true) => {
      fit(home, animate)
      setAway(false)
    },
    fitFarm: (animate = true) => {
      fit(all, animate)
      setAway(true)
    },
    /** What is drawn right now, for the key. */
    roles: () => {
      const out = new Set<MapRole>()
      for (const src of [shapes, extra, ...(flagLayer.getVisible() ? [flagged] : [])]) src.forEachFeature((f) => void (f.get('role') && out.add(f.get('role') as MapRole)))
      return out
    },
    destroy: () => {
      cancelAnimationFrame(arranging)
      map.setTarget(undefined)
    },
  }
}
