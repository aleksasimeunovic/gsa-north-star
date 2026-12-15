import { useEffect, useRef } from 'react'

/**
 * Recording mode: a circle wherever a pointer goes down, following a drag, fading once it lifts, so a screen
 * recording shows where the finger was. Never catches a pointer itself.
 */
export function TapTrail() {
  const layer = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const dots = new Map<number, HTMLDivElement>()
    const place = (el: HTMLDivElement, e: PointerEvent) => {
      el.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`
    }
    const down = (e: PointerEvent) => {
      const el = document.createElement('div')
      el.className = 'tap-dot'
      place(el, e)
      layer.current?.appendChild(el)
      dots.set(e.pointerId, el)
    }
    const move = (e: PointerEvent) => {
      const el = dots.get(e.pointerId)
      if (el) place(el, e)
    }
    const up = (e: PointerEvent) => {
      const el = dots.get(e.pointerId)
      if (!el) return
      dots.delete(e.pointerId)
      el.dataset.up = ''
      window.setTimeout(() => el.remove(), 450)
    }
    const opts = { capture: true, passive: true }
    window.addEventListener('pointerdown', down, opts)
    window.addEventListener('pointermove', move, opts)
    window.addEventListener('pointerup', up, opts)
    window.addEventListener('pointercancel', up, opts)
    return () => {
      window.removeEventListener('pointerdown', down, opts)
      window.removeEventListener('pointermove', move, opts)
      window.removeEventListener('pointerup', up, opts)
      window.removeEventListener('pointercancel', up, opts)
      dots.forEach((el) => el.remove())
    }
  }, [])
  return <div ref={layer} className="tap-layer" aria-hidden="true" />
}
