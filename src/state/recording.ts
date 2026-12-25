import { useCallback, useEffect, useState } from 'react'
import { moment, type FieldStart, type MomentId, type SplitStart, type SubmitStart } from '../logic/moments'
import { saveSavedAt, saveState } from './persist'

// Recording mode: prototype controls only, never product UI. Kept apart from his answers.
const PREFS = 'gsa-north-star/recording'
const SPLIT = 'gsa-north-star/jump-split'
const FIELD = 'gsa-north-star/jump-field'
const SUBMIT = 'gsa-north-star/jump-submit'

/** Window: the app fills the browser. Phone and Desk: the app in a frame of exactly that size, for recording. */
export type RecordingSize = 'window' | 'phone' | 'desk'
export const FRAME: Record<Exclude<RecordingSize, 'window'>, { w: number; h: number }> = {
  phone: { w: 390, h: 844 },
  desk: { w: 1280, h: 800 },
}

export interface RecordingPrefs {
  /** A fading circle wherever a pointer goes down, because screen recordings don't show a finger. */
  taps: boolean
  size: RecordingSize
  /** Amounts in euros (the deck's audience) or dinars. */
  amounts: 'eur' | 'rsd'
  /** Nothing of the prototype on screen: for clean recordings and usability tests. */
  hidden: boolean
  /** A jump switches to the size its clip was planned for, instead of keeping the one he picked. */
  ownSize: boolean
}

const DEFAULTS: RecordingPrefs = { taps: false, size: 'window', amounts: 'eur', hidden: false, ownSize: false }
const params = (() => {
  try {
    return new URLSearchParams(window.location.search)
  } catch {
    return new URLSearchParams()
  }
})()
/** This page is the app inside the recording frame. */
export const framed = params.has('frame') && window.parent !== window
/** `?clean` starts with the Prototype button hidden. */
const clean = params.has('clean')

export function loadPrefs(): RecordingPrefs {
  try {
    const p = { ...DEFAULTS, ...JSON.parse(window.localStorage.getItem(PREFS) ?? '{}') }
    return { taps: !!p.taps, size: p.size in FRAME ? p.size : 'window', amounts: p.amounts === 'rsd' ? 'rsd' : 'eur', hidden: !!p.hidden, ownSize: !!p.ownSize }
  } catch {
    return DEFAULTS
  }
}

export function savePrefs(p: RecordingPrefs) {
  try {
    window.localStorage.setItem(PREFS, JSON.stringify(p))
  } catch {
    // The toggles still work for this visit.
  }
}

if (clean && !framed) savePrefs({ ...loadPrefs(), hidden: true })

/** The prefs, kept in step between the page and the app in its frame (a storage event reaches the other). */
export function useRecordingPrefs() {
  const [prefs, setPrefs] = useState<RecordingPrefs>(loadPrefs)
  useEffect(() => {
    const sync = (e: StorageEvent) => e.key === PREFS && setPrefs(loadPrefs())
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  const set = useCallback((p: Partial<RecordingPrefs>) => {
    setPrefs((was) => {
      const next = { ...was, ...p }
      savePrefs(next)
      return next
    })
  }, [])
  return [prefs, set] as const
}

/** Messages between the recording page and the app in its frame. Same origin only. */
export type ProtoMessage = { gsa: 'toggle' } | { gsa: 'hide' } | { gsa: 'role'; role: 'farmer' | 'advisor' } | { gsa: 'reset' } | { gsa: 'hash'; hash: string }
export const fromSameOrigin = (e: MessageEvent) => e.origin === window.location.origin && typeof e.data === 'object' && e.data !== null && 'gsa' in e.data

/** Open or close the Prototype panel: from the app in a frame, the panel lives on the page around it. */
export function toggleProtoPanel() {
  if (framed) window.parent.postMessage({ gsa: 'toggle' } satisfies ProtoMessage, window.location.origin)
  else window.dispatchEvent(new Event('gsa-proto'))
}

/** Jelena's moments are recorded on a desk, Milan's on a phone. */
export const momentSize = (id: MomentId): RecordingSize => (moment(id).state.role === 'advisor' ? 'desk' : 'phone')

/** Reset, play the answers that lead to a moment, and open its screen, from a fresh page, at the size he picked. */
export function jumpTo(id: MomentId) {
  const m = moment(id)
  saveState(m.state)
  saveSavedAt(new Date().toISOString())
  const prefs = loadPrefs()
  if (prefs.ownSize) savePrefs({ ...prefs, size: momentSize(id) })
  try {
    if (m.split) window.sessionStorage.setItem(SPLIT, m.split)
    else window.sessionStorage.removeItem(SPLIT)
    if (m.field) window.sessionStorage.setItem(FIELD, JSON.stringify(m.field))
    else window.sessionStorage.removeItem(FIELD)
    if (m.submit) window.sessionStorage.setItem(SUBMIT, m.submit)
    else window.sessionStorage.removeItem(SUBMIT)
  } catch {
    // Without it the river field opens on GSA's line, one tap from the editor.
  }
  window.scrollTo(0, 0)
  window.location.hash = `#/${m.route}`
  window.location.reload()
}

/**
 * Where a screen should open after a jump, read once when the page loads and kept until he moves on from it, so a
 * remount while the page settles still opens the same place. The recording page passes it on to the app in its frame.
 */
const jumped = (key: string): string | null => {
  try {
    if (!framed && loadPrefs().size !== 'window') return null
    const v = window.sessionStorage.getItem(key)
    window.sessionStorage.removeItem(key)
    return v
  } catch {
    return null
  }
}

/** The river field's review: the editor, or what the split changes. */
let split = jumped(SPLIT) as SplitStart | null
export const splitStart = () => split
export const forgetSplitStart = () => {
  split = null
}

/** Adding a field: its step, and a drawing under way. */
let field: FieldStart | null = (() => {
  const v = jumped(FIELD)
  try {
    return v ? (JSON.parse(v) as FieldStart) : null
  } catch {
    return null
  }
})()
export const fieldStart = () => field
export const forgetFieldStart = () => {
  field = null
}

/** The Summary: the last check before he submits. */
let submit = jumped(SUBMIT) as SubmitStart | null
export const submitStart = () => submit
export const forgetSubmitStart = () => {
  submit = null
}
