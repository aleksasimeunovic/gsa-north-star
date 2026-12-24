import { useEffect } from 'react'

let open = 0
/** Marks the page while a drawer or dialog of the product is open, so nothing floats over it. */
export function useDialogOpen(on: boolean) {
  useEffect(() => {
    if (!on) return
    open++
    document.documentElement.toggleAttribute('data-dialog', true)
    return () => {
      open--
      if (!open) document.documentElement.removeAttribute('data-dialog')
    }
  }, [on])
}
