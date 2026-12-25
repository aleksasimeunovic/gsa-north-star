import { useState } from 'react'
import { finish } from '../copy/en'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { Icon } from '../ui/Icon'
import { useApp } from './AppContext'

/** He is changing an application he already submitted: what he sent still stands, and he can go back to it. */
export function AmendBanner() {
  const { state, dispatch, go } = useApp()
  const [asking, setAsking] = useState(false)
  if (!state.sent) return null
  return (
    <div className="amend-banner">
      <Icon name="info" />
      <p>{finish.amend.banner(state.reference ?? '')}</p>
      <Button size="small" onClick={() => setAsking(true)}>{finish.amend.discard}</Button>
      <ConfirmDialog
        open={asking}
        title={finish.amend.discardAsk}
        cancel={finish.amend.keep}
        confirm={finish.amend.discard}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          dispatch({ type: 'discard_changes' })
          go('receipt')
        }}
      >
        <p>{finish.amend.discardNote}</p>
      </ConfirmDialog>
    </div>
  )
}
