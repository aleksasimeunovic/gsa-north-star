import { createContext, useContext, type Dispatch } from 'react'
import type { derive } from '../logic/derive'
import type { Action, AppState } from '../state/actions'
import type { SaveState } from '../state/store'

export interface AppCtx {
  state: AppState
  derived: ReturnType<typeof derive>
  dispatch: Dispatch<Action>
  go: (screen: string, target?: string) => void
  saving: SaveState
}

export const AppContext = createContext<AppCtx | null>(null)
export const useApp = () => useContext(AppContext)!
