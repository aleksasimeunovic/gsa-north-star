import { useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { advisor, en, header as copy } from '../copy/en'
import { ADVISOR } from '../data/scenarios'
import { advisorQueue } from '../logic/advisor'
import { Button } from '../ui/Button'
import { Drawer } from '../ui/Drawer'
import { Icon } from '../ui/Icon'
import { Popover } from '../ui/Popover'
import { useApp } from './AppContext'
import { AskHeader } from './AskJelena'

/** Short help for the person signed in. */
function HelpDrawer({ open, onClose, returnFocusTo }: { open: boolean; onClose: () => void; returnFocusTo: React.RefObject<HTMLElement> }) {
  const { state } = useApp()
  const isJelena = state.role === 'advisor'
  return (
    <Drawer open={open} title={copy.help} onClose={onClose} returnFocusTo={returnFocusTo}>
      <div className="help-list">
        {(isJelena ? copy.advisorHelp : copy.farmerHelp).map(([q, a]) => (
          <section key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </section>
        ))}
      </div>
    </Drawer>
  )
}

function Account({ onHelp }: { onHelp: () => void }) {
  const { state, derived, saving, go } = useApp()
  const isJelena = state.role === 'advisor'
  const g = derived.scenario.generalData
  const name = isJelena ? ADVISOR.name : g.holder
  return (
    <Popover
      className="account-button"
      label={copy.account(name)}
      trigger={
        <>
          <span className="avatar" aria-hidden="true">{name.split(' ').map((w) => w[0]).join('')}</span>
          <span className="account-name">{isJelena ? copy.jelena(name) : name}</span>
          <Icon name="expand" size="sm" />
        </>
      }
    >
      {(close) => (
        <div className="account-menu">
          <div>
            <strong>{name}</strong>
            <span className="hint">{isJelena ? ADVISOR.office : copy.farm(g.farmNumber)}</span>
          </div>
          <button
            type="button"
            className={isJelena ? 'menu-row phone-only' : 'menu-row'}
            onClick={() => {
              close()
              onHelp()
            }}
          >
            {copy.help}
          </button>
          <button
            type="button"
            className="menu-row"
            onClick={() => {
              close()
              go('signed-out')
            }}
          >
            <span>{copy.signOut}</span>
            <span className="hint">{saving.status === 'failed' ? en.save.failed : copy.allSaved}</span>
          </button>
        </div>
      )}
    </Popover>
  )
}

/** Jelena's two places: her cases, with how many need her, and her farmers. */
function AdvisorTabs({ screen }: { screen: string }) {
  const { state } = useApp()
  const needs = advisorQueue(state).filter((c) => c.state === 'assigned').length
  const tabs: { screen: string; label: ReactNode }[] = [
    {
      screen: 'queue',
      label: (
        <>
          {advisor.tabs.cases}
          {needs > 0 && <span className="tab-count" aria-label={advisor.farmers.needsYou(needs)}>{needs}</span>}
        </>
      ),
    },
    { screen: 'farmers', label: advisor.tabs.farmers },
  ]
  return (
    <nav className="advisor-tabs" aria-label={advisor.tabs.label}>
      {tabs.map((t) => (
        <a key={t.screen} href={`#/${t.screen}`} aria-current={screen === t.screen ? 'page' : undefined}>{t.label}</a>
      ))}
    </nav>
  )
}

/** In a farmer's application Jelena sees whose it is, and her way back. */
function ContextBar() {
  const { derived } = useApp()
  const g = derived.scenario.generalData
  return (
    <div className="context-bar">
      <a href="#/queue"><Icon name="back" size="sm" /> {advisor.tabs.cases}</a>
      <span className="context-who">{copy.context(g.holder, g.farmNumber)}</span>
      <span className="context-badge">{advisor.view}</span>
    </div>
  )
}

/** The same header for both of them: who GSA is, the way to hand over a question (Jelena has help there), and who is signed in. */
export function Header({ screen, brandProps }: { screen: string; brandProps: HTMLAttributes<HTMLAnchorElement> }) {
  const { state } = useApp()
  const [help, setHelp] = useState(false)
  const opener = useRef<HTMLElement | null>(null)
  const openHelp = () => {
    opener.current = document.activeElement as HTMLElement
    setHelp(true)
  }
  const isJelena = state.role === 'advisor'
  const desk = screen === 'queue' || screen === 'farmers'
  return (
    <header className="topbar">
      <div className="topbar-row">
        <a href={isJelena ? '#/queue' : '#/welcome'} className="brand" {...brandProps}>
          {en.appName} <span className="brand-sub">{isJelena ? copy.advisorSub : en.appSub}</span>
        </a>
        {isJelena && <AdvisorTabs screen={screen} />}
        <div className="topbar-end">
          {isJelena ? (
            <Button variant="ghost" className="help-button" aria-haspopup="dialog" aria-expanded={help} onClick={openHelp}>
              <Icon name="help" size="sm" /> {copy.help}
            </Button>
          ) : (
            screen !== 'signed-out' && <AskHeader />
          )}
          <Account onHelp={openHelp} />
        </div>
      </div>
      {isJelena && !desk && <ContextBar />}
      <HelpDrawer open={help} onClose={() => setHelp(false)} returnFocusTo={opener} />
    </header>
  )
}
