import { header as copy } from '../copy/en'
import { useApp } from '../components/AppContext'
import { Button } from '../ui/Button'
import { Text } from '../ui/Layout'

/** Signed out, with nothing lost: one way back in. */
export function SignedOut() {
  const { state, go } = useApp()
  return (
    <div className="signed-out">
      <h1 tabIndex={-1}>{copy.signedOut}</h1>
      <Text variant="secondary">{copy.signedOutText}</Text>
      <Button variant="primary" onClick={() => go(state.role === 'advisor' ? 'queue' : 'welcome')}>{copy.signIn}</Button>
    </div>
  )
}
