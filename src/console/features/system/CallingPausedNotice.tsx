// Shown on a business's pages while calling is paused for every business (System).
import { Link } from 'react-router'
import { Alert } from '../../components/ui'
import { useCallingPaused } from './calling-switch'

export function CallingPausedNotice() {
  if (!useCallingPaused()) return null
  return (
    <Alert tone="warning" title="Calling is paused for every business.">
      No call starts for any business, this one included, until calling is resumed on the{' '}
      <Link to="/system" className="font-medium underline">
        System
      </Link>{' '}
      page.
    </Alert>
  )
}
