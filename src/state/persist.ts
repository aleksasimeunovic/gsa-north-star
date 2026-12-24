import type { AppState } from './actions'

const KEY = 'gsa-north-star/v10'
const SAVED_AT = 'gsa-north-star/saved-at'

// Storage can be missing or blocked; the app must work without it.
export function loadState(): AppState | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AppState
    return parsed.version === 15 ? parsed : null
  } catch {
    return null
  }
}

export function saveState(state: AppState): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

/** When the answers were last saved, so a return visit can still say so. */
export function loadSavedAt(): string | null {
  try {
    return window.localStorage.getItem(SAVED_AT)
  } catch {
    return null
  }
}

export function saveSavedAt(at: string | null) {
  try {
    if (at) window.localStorage.setItem(SAVED_AT, at)
    else window.localStorage.removeItem(SAVED_AT)
  } catch {
    // The time is only shown for this visit.
  }
}
