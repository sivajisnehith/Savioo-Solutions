// What the owner reads about a call that has not rung yet. Pure.
import type { CallRequest } from '../../api/types'

type Place = Pick<CallRequest, 'status' | 'position' | 'expected_wait_seconds'>

/** "Next in line, about 2 min." The wait is an estimate, so it is rounded up to minutes. */
export function placeInLine({ status, position, expected_wait_seconds }: Place): string {
  if (status === 'starting') return 'Starting now.'
  const before = (position ?? 1) - 1
  const minutes = Math.ceil((expected_wait_seconds ?? 0) / 60)
  const wait = minutes > 0 ? `about ${minutes} min` : 'any moment now'
  if (before <= 0) return `Next in line, ${wait}.`
  return `${before} ${before === 1 ? 'call goes' : 'calls go'} first, ${wait}.`
}

type Ending = { tone: 'info' | 'warning'; title: string; text: string }

/** Why a call left the queue without ringing; null while it waits or once it was called. */
export function endingOf(status: CallRequest['status']): Ending | null {
  switch (status) {
    case 'cancelled':
      return { tone: 'info', title: 'Call cancelled', text: 'The customer was not called.' }
    case 'expired':
      return {
        tone: 'warning',
        title: 'The line stayed busy for too long',
        text: 'The customer was not called. You can ask for the call again.',
      }
    case 'not_called':
      return {
        tone: 'warning',
        title: 'This customer cannot be called',
        text: 'They asked not to be called, or your agent is not ready.',
      }
    default:
      return null
  }
}
