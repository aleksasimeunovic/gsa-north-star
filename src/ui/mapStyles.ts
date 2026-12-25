import { Fill, Stroke, Style } from 'ol/style'

// One grammar for every map: his field is solid white, what GSA suggests or he hasn't confirmed yet is dashed
// amber, land in question is hatched amber, a neighbour is a thin faint line, and red can't be. Every line has a
// dark casing, so it reads on any field.
const white = '#fff'
const halo = 'rgba(0,0,0,0.6)'

function pattern(size: number, draw: (ctx: CanvasRenderingContext2D) => void): CanvasPattern | string {
  if (typeof document === 'undefined') return 'rgba(255,255,255,0.3)'
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  if (!ctx) return 'rgba(255,255,255,0.3)'
  draw(ctx)
  return ctx.createPattern(c, 'repeat') ?? 'rgba(255,255,255,0.3)'
}

/** A colour token from the theme as rgba, so the map's red is the app's red (the canvas reads it back as pixels). */
function token(name: string, fallback: string, alpha = 1): string {
  if (typeof document === 'undefined') return fallback
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!ctx) return fallback
  ctx.fillStyle = v
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return `rgba(${r},${g},${b},${alpha})`
}

const AMBER = 'rgb(255 186 48)'
const amber = (alpha = 1) => token('--map-amber', AMBER, alpha)

let hatched: CanvasPattern | string | null = null
/** Hatched amber: land in question (the road strip, something built, an overlap). */
export const hatch = () =>
  (hatched ??= pattern(14, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'
    ctx.fillRect(0, 0, 14, 14)
    ctx.strokeStyle = amber()
    ctx.lineWidth = 3
    ctx.beginPath()
    for (const o of [-14, 0, 14]) {
      ctx.moveTo(o, 14)
      ctx.lineTo(o + 14, 0)
    }
    ctx.stroke()
  }))

const line = (width: number, dash?: number[], colour = white, casing = halo) => [
  new Style({ stroke: new Stroke({ color: casing, width: width + 3, lineDash: dash }) }),
  new Style({ stroke: new Stroke({ color: colour, width, lineDash: dash }) }),
]
const fill = (color: string | CanvasPattern) => new Style({ fill: new Fill({ color }) })

/**
 * - field: his field, confirmed
 * - faint: his other fields, for orientation: the same line, lighter
 * - lit: fields an incentive covers, brighter than the rest
 * - split: the line that splits a field, once it is his
 * - neighbour: someone else's field
 * - land: registered farmland, a soft tint with no line, so it never reads as a field's edge
 * - flag, proposed, spot: what the photo or a record flags, and what GSA suggests
 * - draft, editing: what he has moved or drawn and not confirmed yet
 * - strip, overlap: land in question, hatched
 * - guide: an edge he can join, dotted
 * - hover: the part under the pointer, when tapping it does something
 * - error: what can't be, or a part with something missing
 */
export type MapRole = 'field' | 'faint' | 'neighbour' | 'land' | 'flag' | 'editing' | 'draft' | 'strip' | 'overlap' | 'split' | 'proposed' | 'guide' | 'spot' | 'hover' | 'error' | 'lit'

export function mapStyle(role: MapRole): Style[] {
  switch (role) {
    case 'field':
      return [fill('rgba(255,255,255,0.04)'), ...line(2.5)]
    case 'faint':
      return line(1.5, undefined, 'rgba(255,255,255,0.85)', 'rgba(0,0,0,0.4)')
    case 'lit':
      return [fill('rgba(255,255,255,0.28)'), ...line(2.5)]
    case 'split':
      return line(2.5)
    case 'neighbour':
      return [fill('rgba(255,255,255,0.01)'), new Style({ stroke: new Stroke({ color: 'rgba(255,255,255,0.5)', width: 1.5 }) })]
    case 'land':
      return [fill('rgba(226,240,196,0.22)')]
    case 'flag':
      return [fill(amber(0.14)), ...line(2.5, [9, 6], amber())]
    case 'spot':
    case 'editing':
      return [fill(amber(0.12)), ...line(2.5, [9, 6], amber())]
    case 'proposed':
    case 'draft':
      return line(3, [10, 6], amber())
    case 'strip':
    case 'overlap':
      return [fill(hatch()), ...line(2, undefined, amber())]
    case 'guide':
      return line(1.5, [2, 5])
    case 'hover':
      return [fill('rgba(255,255,255,0.22)')]
    case 'error':
      return [fill(token('--error', 'rgb(220 38 38)', 0.35)), ...line(3, undefined, token('--error', 'rgb(220 38 38)'))]
  }
}

/** How a field he draws reads: fine, something left to do, or where it can't be. */
export type DrawMark = 'ok' | 'look' | 'error'

/**
 * The field he draws isn't confirmed yet, so it is dashed amber like everything else that isn't; red where it can't be.
 * - shape: the field as it would be, filled lightly so the photo stays readable
 * - path: the edges he has placed
 * - band: from his last corner to the cross, and back to his first: thinner, not placed yet
 */
export function drawStyle(part: 'shape' | 'path' | 'band', mark: DrawMark): Style[] {
  const red = mark === 'error'
  if (part === 'shape') return [fill(red ? errorColour() : amber(0.14))]
  return line(part === 'band' ? 1.5 : 3, part === 'band' ? [4, 6] : [10, 6], red ? token('--error', 'rgb(220 38 38)') : amber())
}

export const errorColour = () => token('--error', 'rgb(220 38 38)', 0.55)
