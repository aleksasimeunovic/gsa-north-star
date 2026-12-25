import { useSyncExternalStore } from 'react'
import type { TaskId } from '../logic/application'

/** The question in front of him, on a card or on the map, so the header's "I can't do this myself" is about that one. */
let current: TaskId | null = null
const listeners = new Set<() => void>()
export function setCurrentTask(id: TaskId | null) {
  if (current === id) return
  current = id
  listeners.forEach((l) => l())
}
export const useCurrentTask = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
