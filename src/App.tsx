import { en, home, setCurrency } from './copy/en'
import type { AppState } from './state/actions'
import { daysLeft } from './logic/readiness'
import { AdvisorSwitcher } from './components/AdvisorSwitcher'
import { AppContext } from './components/AppContext'
import { PrototypeControls } from './components/PrototypeControls'
import { RecordingFrame } from './components/RecordingFrame'
import { TapTrail } from './components/TapTrail'
import { useEffect, useRef } from 'react'
import { framed, fromSameOrigin, toggleProtoPanel, useRecordingPrefs, type ProtoMessage, type RecordingPrefs } from './state/recording'
import { SaveButton } from './components/SaveButton'
import { derive } from './logic/derive'
import { AdvisorQueue } from './screens/AdvisorQueue'
import { Application } from './screens/Application'
import { Receipt } from './screens/Receipt'
import { Renewal } from './screens/Renewal'
import { useHashScreen } from './state/useHashScreen'
import { useStore } from './state/store'
import { DensityContext } from './ui/Density'
import { Icon } from './ui/Icon'
import { Note, NotesContext } from './ui/Note'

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
  const { state, dispatch, savedAt, saveFailed, saveTap, saveNow, restored } = useStore()
  const { screen, target, go } = useHashScreen()
  const derived = derive(state)
  const submitted = !!state.answers.submittedAt
  const left = daysLeft(derived.scenario.today, derived.scenario.window.closes)
  // Jelena sees a farmer's application exactly as he does; only her problems are denser.
  const density = screen === 'queue' ? 'compact' : 'comfortable'
  const longPress = useLongPress(toggleProtoPanel)
  const onRole = (role: AppState['role']) => {
    dispatch({ type: 'set_role', role })
    go(role === 'advisor' ? 'queue' : 'welcome')
  }
  const onReset = () => {
    dispatch({ type: 'reset' })
    go('welcome')
  }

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

  // In the recording frame: the panel outside it drives the app, and the shortcut reaches it from inside.
  const bridge = useRef({ onRole, onReset })
  bridge.current = { onRole, onReset }
  useEffect(() => {
    if (!framed) return
    document.documentElement.toggleAttribute('data-framed', true)
    const onMessage = (e: MessageEvent) => {
      if (!fromSameOrigin(e) || e.source !== window.parent) return
      const m = e.data as ProtoMessage
      if (m.gsa === 'role') bridge.current.onRole(m.role)
      if (m.gsa === 'reset') bridge.current.onReset()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && e.altKey && e.code === 'KeyP') {
        e.preventDefault()
        toggleProtoPanel()
      }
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
    ) : screen === 'renewal' ? (
      <Renewal />
    ) : (screen === 'receipt' || screen === 'submit') && submitted ? (
      <Receipt />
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
    <AppContext.Provider value={{ state, derived, dispatch, go }}>
      <DensityContext.Provider value={density}>
        <NotesContext.Provider value={false}>
          <div className="page" data-screen={screen} data-density={density}>
            <header className="topbar">
              <a href="#/welcome" className="brand" {...longPress}>
                {en.appName} <span className="brand-sub">{en.appSub}</span>
              </a>
              {state.role === 'advisor' && <AdvisorSwitcher screen={screen} />}
              {!submitted && screen !== 'queue' && (
                <span className="deadline" title={home.deadline(left, derived.scenario.window.closes)}>
                  <Icon name="deadline" size="sm" /> <span>{home.daysLeft(left)}<span className="deadline-more"> {home.toApply}</span></span> <Note kind="eu_mandate" />
                </span>
              )}
              {!submitted && screen !== 'queue' ? (
                <span className="saved">
                  <SaveButton savedAt={savedAt} restored={restored} failed={saveFailed} tap={saveTap} onSave={saveNow} />
                </span>
              ) : (
                savedAt && (
                  <span className="saved">
                    <Icon name="check" size="sm" /> <span className="saved-text">{en.saved}</span>
                  </span>
                )
              )}
              {!framed && <PrototypeControls role={state.role} onRole={onRole} onReset={onReset} prefs={prefs} setPrefs={setPrefs} />}
            </header>
            <main className="main">{main}</main>
            {prefs.taps && <TapTrail />}
          </div>
        </NotesContext.Provider>
      </DensityContext.Provider>
    </AppContext.Provider>
  )
}
