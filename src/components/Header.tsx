import { useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { advisor, en, formatDate, header as copy } from '../copy/en'
import { ADVISOR } from '../data/scenarios'
import { advisorQueue, milanCaseState } from '../logic/advisor'
import { daysLeft } from '../logic/readiness'
import { Button } from '../ui/Button'
import { Drawer } from '../ui/Drawer'
import { Icon } from '../ui/Icon'
import { Popover } from '../ui/Popover'
import { Segmented } from '../ui/Segmented'
import { useApp } from './AppContext'

/** The last week is a warning, the last day is the last chance. */
const CLOSE_DAYS = 7

/** The one date he must not miss, counted from the same two dates everywhere. */
function DeadlineChip() {
  const { derived } = useApp()
  const { today, window: w } = derived.scenario
  const left = daysLeft(today, w.closes)
  const tone = left <= 0 ? 'last' : left <= CLOSE_DAYS ? 'close' : undefined
  return (
    <span className="deadline" data-tone={tone}>
      <Icon name="deadline" size="sm" />
      <span className="deadline-long">{copy.deadline(left, formatDate(w.closes))}</span>
      <span className="deadline-short" aria-hidden="true">{copy.days(left)}</span>
    </span>
  )
}

/** Short help for the person signed in, and for Milan the way to his advisor. */
function HelpDrawer({ open, onClose, returnFocusTo }: { open: boolean; onClose: () => void; returnFocusTo: React.RefObject<HTMLElement> }) {
  const { state, go } = useApp()
  const isJelena = state.role === 'advisor'
  const sent = milanCaseState(state)
  const close = (then: () => void) => () => {
    onClose()
    then()
  }
  return (
    <Drawer open={open} title={copy.help} onClose={onClose} returnFocusTo={returnFocusTo}>
      <div className="help-list">
        {(isJelena ? copy.advisorHelp : copy.farmerHelp).map(([q, a]) => (
          <section key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </section>
        ))}
        {!isJelena && (
          <section>
            <h3>{copy.advisorTitle(ADVISOR.name, ADVISOR.office)}</h3>
            <p>{sent ? copy.advisorHasIt : copy.advisorText}</p>
            <Button onClick={close(() => go('apply', 'task-field_upper'))}>{sent ? copy.advisorSee : copy.advisorAsk}</Button>
          </section>
        )}
      </div>
    </Drawer>
  )
}

function Account({ onHelp }: { onHelp: () => void }) {
  const { state, derived, saving, go } = useApp()
  const isJelena = state.role === 'advisor'
  const g = derived.scenario.generalData
  const name = isJelena ? ADVISOR.name : g.holder
  const [lang, setLang] = useState<'sr' | 'en'>('en')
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
          <Segmented label={copy.language} value={lang} onChange={setLang} options={[{ value: 'sr', label: 'Srpski' }, { value: 'en', label: 'English' }]} />
          {lang === 'sr' && <p className="hint" lang="sr" role="status">{copy.serbian}</p>}
          <button
            type="button"
            className="menu-row phone-only"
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

/** The same header for both of them: who GSA is, the one date, help and who is signed in. */
export function Header({ screen, brandProps }: { screen: string; brandProps: HTMLAttributes<HTMLAnchorElement> }) {
  const { state } = useApp()
  const [help, setHelp] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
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
          {!isJelena && !state.answers.submittedAt && <DeadlineChip />}
          <Button ref={opener} variant="ghost" className="help-button" aria-haspopup="dialog" aria-expanded={help} onClick={() => setHelp(true)}>
            <Icon name="help" size="sm" /> {copy.help}
          </Button>
          <Account onHelp={() => setHelp(true)} />
        </div>
      </div>
      {isJelena && !desk && <ContextBar />}
      <HelpDrawer open={help} onClose={() => setHelp(false)} returnFocusTo={opener} />
    </header>
  )
}
