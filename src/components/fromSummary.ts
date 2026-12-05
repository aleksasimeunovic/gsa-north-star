import { useSyncExternalStore } from 'react'

/**
 * Whether he left the Summary to fix something: then the bar's way back is to the Summary. Set only from the
 * Summary, cleared when he is back there or picks a part in the stepper himself.
 */
let on = false
const listeners = new Set<() => void>()
export function setFromSummary(v: boolean) {
  if (on === v) return
  on = v
  listeners.forEach((l) => l())
}
export const useFromSummary = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => on,
  )
