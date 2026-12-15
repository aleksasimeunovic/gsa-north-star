import { moment, type MomentId, type SplitStart } from '../logic/moments'
import { saveState } from './persist'

// Recording mode: prototype controls only, never product UI. Kept apart from his answers.
const PREFS = 'gsa-north-star/recording'
const SPLIT = 'gsa-north-star/jump-split'

export interface RecordingPrefs {
  /** A fading circle wherever a pointer goes down, because screen recordings don't show a finger. */
  taps: boolean
  /** The Prototype launcher hidden; Shift + Alt + P opens the drawer. */
  clean: boolean
}

export function loadPrefs(): RecordingPrefs {
  try {
    return { taps: false, clean: false, ...JSON.parse(window.localStorage.getItem(PREFS) ?? '{}') }
  } catch {
    return { taps: false, clean: false }
  }
}

export function savePrefs(p: RecordingPrefs) {
  try {
    window.localStorage.setItem(PREFS, JSON.stringify(p))
  } catch {
    // The toggles still work for this visit.
  }
}

/** Reset, play the answers that lead to a moment, and open its screen, from a fresh page. */
export function jumpTo(id: MomentId) {
  const m = moment(id)
  saveState(m.state)
  try {
    if (m.split) window.sessionStorage.setItem(SPLIT, m.split)
    else window.sessionStorage.removeItem(SPLIT)
  } catch {
    // Without it the river field opens on GSA's line, one tap from the editor.
  }
  window.location.hash = `#/${m.route}`
  window.location.reload()
}

/**
 * Where the river field's review should open after a jump: read once when the page loads, and kept until he
 * moves on from that step, so a remount while the page settles still opens the same place.
 */
let jumped: SplitStart | null = (() => {
  try {
    const v = window.sessionStorage.getItem(SPLIT) as SplitStart | null
    window.sessionStorage.removeItem(SPLIT)
    return v
  } catch {
    return null
  }
})()
export const splitStart = () => jumped
export const forgetSplitStart = () => {
  jumped = null
}
