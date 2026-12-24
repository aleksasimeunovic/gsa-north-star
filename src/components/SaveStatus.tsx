import { en, formatTime } from '../copy/en'
import { Icon } from '../ui/Icon'
import { useApp } from './AppContext'

const copy = en.save

/**
 * His answers are kept as he goes, said once and quietly: saving, saved and when, or not saved with a way to try
 * again. Not a button: there is nothing for him to do unless saving failed.
 */
export function SaveStatus() {
  const { saving } = useApp()
  return (
    <span className="save-status" role="status" data-status={saving.status}>
      {saving.status === 'saving' && copy.saving}
      {saving.status === 'saved' && saving.at && (
        <>
          <Icon name="check" size="sm" /> {copy.saved(formatTime(saving.at))}
        </>
      )}
      {saving.status === 'failed' && (
        <>
          <Icon name="error" size="sm" /> {copy.failed}
          <button type="button" className="text-link" onClick={saving.retry}>{copy.retry}</button>
        </>
      )}
    </span>
  )
}
