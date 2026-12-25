import { en, setCurrency } from './copy/en'
import type { AppState } from './state/actions'
import { AppContext } from './components/AppContext'
import { Header } from './components/Header'
import { PrototypeControls } from './components/PrototypeControls'
import { RecordingFrame } from './components/RecordingFrame'
import { TapTrail } from './components/TapTrail'
import { useEffect, useRef, useState } from 'react'
import { framed, fromSameOrigin, toggleProtoPanel, useRecordingPrefs, type ProtoMessage, type RecordingPrefs } from './state/recording'
import { derive } from './logic/derive'
import { lastAsked } from './logic/advisor'
import { AdvisorQueue } from './screens/AdvisorQueue'
import { Application } from './screens/Application'
import { AdvisorFarmers } from './screens/AdvisorFarmers'
import { Opening } from './screens/Opening'
import { Receipt } from './screens/Receipt'
import { Renewal } from './screens/Renewal'
import { SignedOut } from './screens/SignedOut'
import { useHashScreen } from './state/useHashScreen'
import { useStore } from './state/store'
import { DensityContext } from './ui/Density'
import { NotesContext } from './ui/Note'

export function App() {
  const [prefs, setPrefs] = useRecordingPrefs()
  setCurrency(prefs.amounts)
  // Recording mode: the page holds the frame and the Prototype panel; the app runs inside the frame.
  if (!framed && prefs.size !== 'window') return <RecordingFrame prefs={prefs} setPrefs={setPrefs} />
  return <Product prefs={prefs} setPrefs={setPrefs} />
}

/** Two seconds on the wordmark opens the Prototype panel on a touch screen; a short tap still goes home. */
function useLongPress(onLong: () => void) {
  const timer = useRef<number>()
  const fired = useRef(false)
  const cancel = () => window.clearTimeout(timer.current)
  return {
    onPointerDown: () => {
      fired.current = false
      cancel()
      timer.current = window.setTimeout(() => {
        fired.current = true
        onLong()
      }, 2000)
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: React.MouseEvent) => fired.current && e.preventDefault(),
    onClick: (e: React.MouseEvent) => {
      if (fired.current) e.preventDefault()
      fired.current = false
    },
  }
}

function Product({ prefs, setPrefs }: { prefs: RecordingPrefs; setPrefs: (p: Partial<RecordingPrefs>) => void }) {
  const { state, dispatch, saving } = useStore()
  const { screen, target, go } = useHashScreen()
  const derived = derive(state)
  const submitted = !!state.answers.submittedAt
  // Jelena sees a farmer's application exactly as he does; only her problems are denser.
  const density = screen === 'queue' || screen === 'farmers' ? 'compact' : 'comfortable'
  const longPress = useLongPress(toggleProtoPanel)
  const onRole = (role: AppState['role']) => {
    dispatch({ type: 'set_role', role })
    // Straight to what Milan sent her, once he has sent it.
    if (role === 'advisor') go('queue', lastAsked(state) ?? undefined)
    else go('apply')
  }
  const onReset = () => {
    dispatch({ type: 'reset' })
    go('welcome')
  }

  // The header gets its edge once anything has moved under it: the page, or the column that scrolls in its place.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = (e: Event) => {
      const el = e.target instanceof HTMLElement ? e.target : null
      if (el && !el.matches('.flow, .step-scroll')) return
      setScrolled((el ? el.scrollTop : window.scrollY) > 0)
    }
    setScrolled(false)
    document.addEventListener('scroll', onScroll, { capture: true, passive: true })
    return () => document.removeEventListener('scroll', onScroll, { capture: true })
  }, [screen, target])

  // A page title per screen: what its heading says, then GSA.
  useEffect(() => {
    const set = () => {
      const h = document.querySelector('main h1')?.textContent?.trim()
      const t = h ? `${h} · ${en.appName}` : en.appName
      if (document.title !== t) document.title = t
    }
    set()
    const main = document.querySelector('main')
    if (!main) return
    const watch = new MutationObserver(set)
    watch.observe(main, { childList: true, subtree: true, characterData: true })
    return () => watch.disconnect()
  }, [])

  // Which frame it is recorded in: a phone's has a camera cutout to stay clear of.
  useEffect(() => {
    if (framed) document.documentElement.dataset.framed = prefs.size
  }, [prefs.size])

  // In the recording frame: the panel outside it drives the app, and the shortcut reaches it from inside.
  const bridge = useRef({ onRole, onReset })
  bridge.current = { onRole, onReset }
  useEffect(() => {
    if (!framed) return
    const onMessage = (e: MessageEvent) => {
      if (!fromSameOrigin(e) || e.source !== window.parent) return
      const m = e.data as ProtoMessage
      if (m.gsa === 'role') bridge.current.onRole(m.role)
      if (m.gsa === 'reset') bridge.current.onReset()
    }
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey || !e.altKey || (e.code !== 'KeyP' && e.code !== 'KeyH')) return
      e.preventDefault()
      if (e.code === 'KeyP') toggleProtoPanel()
      else window.parent.postMessage({ gsa: 'hide' } satisfies ProtoMessage, window.location.origin)
    }
    const onHash = () => window.parent.postMessage({ gsa: 'hash', hash: window.location.hash } satisfies ProtoMessage, window.location.origin)
    window.addEventListener('message', onMessage)
    window.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    return () => {
      window.removeEventListener('message', onMessage)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('hashchange', onHash)
    }
  }, [])

  const main =
    screen === 'queue' ? (
      <AdvisorQueue initial={target} />
    ) : screen === 'farmers' ? (
      <AdvisorFarmers />
    ) : screen === 'signed-out' ? (
      <SignedOut />
    ) : screen === 'renewal' ? (
      <Renewal />
    ) : (screen === 'receipt' || screen === 'submit') && submitted ? (
      <Receipt />
    ) : screen === 'welcome' && !submitted ? (
      <Opening />
    ) : (
      // Reviewing a boundary and the last part (check and submit) belong to the application screen,
      // so what his answer changed is there when he returns.
      <Application
        key={state.scenarioId}
        target={screen === 'submit' ? 'step-submit' : screen === 'review' || screen === 'field' ? null : target}
        review={screen === 'review' ? target : null}
        field={screen === 'field' ? target : null}
      />
    )

  return (
    <AppContext.Provider value={{ state, derived, dispatch, go, saving }}>
      <DensityContext.Provider value={density}>
        <NotesContext.Provider value={false}>
          <div className="page" data-screen={screen} data-density={density} data-context={(state.role === 'advisor' && density === 'comfortable') || undefined} data-scrolled={scrolled || undefined}>
            <Header screen={screen} brandProps={longPress} />
            <main className="main">{main}</main>
            {!framed && <PrototypeControls role={state.role} onRole={onRole} onReset={onReset} prefs={prefs} setPrefs={setPrefs} />}
            {prefs.taps && <TapTrail />}
          </div>
        </NotesContext.Provider>
      </DensityContext.Provider>
    </AppContext.Provider>
  )
}
