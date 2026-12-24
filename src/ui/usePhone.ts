import { useSyncExternalStore } from 'react'

const query = '(max-width: 639px)'
const list = () => window.matchMedia(query)

/** A phone-sized screen, for the few places where the action moves, not only its look. */
export const usePhone = () =>
  useSyncExternalStore(
    (on) => {
      const m = list()
      m.addEventListener('change', on)
      return () => m.removeEventListener('change', on)
    },
    () => list().matches,
  )
