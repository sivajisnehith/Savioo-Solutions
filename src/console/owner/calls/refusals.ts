// What the owner reads when a call cannot start (Phase 3 plan E8). The server's message
// already says what happened; the title names it at a glance, and the text adds what to
// do. Unknown codes fall back to the server's message.
import { errorMessage, isApiError, type ErrorCode } from '../../api/errors'

export type Refusal = {
  /** Tone of the notice: 'info' when nobody did anything wrong and waiting fixes it. */
  tone: 'danger' | 'warning' | 'info'
  title: string
  text: string
  /** LINE_BUSY: seconds until the line should be free (counted down on screen). */
  retryAfterSeconds?: number
  /** CALL_ALREADY_ACTIVE: the call that is going on. */
  activeCallId?: string
  /** CALL_ALREADY_WAITING: the request already in the queue for this customer. */
  waitingRequestId?: string
}

type Known = Omit<Refusal, 'text'> & { text?: string }

const BY_CODE: Partial<Record<ErrorCode, Known>> = {
  LINE_BUSY: { tone: 'info', title: 'The line is busy' },
  OUTSIDE_WINDOW: { tone: 'info', title: 'Outside calling hours' },
  DAILY_CAP_REACHED: { tone: 'info', title: "Today's calls are used up" },
  SPEND_CAP_REACHED: { tone: 'warning', title: "This month's spending limit is reached" },
  INSUFFICIENT_CREDITS: { tone: 'warning', title: 'Not enough credits' },
  NUMBER_OPTED_OUT: {
    tone: 'warning',
    title: 'This customer does not want calls',
    text: 'They asked not to be called again, so Vaani will not call this number.',
  },
  BUSINESS_NOT_ACTIVE: { tone: 'warning', title: 'Your business is not active for calls' },
  CALLING_OFF: { tone: 'info', title: 'Calling is paused' },
  CALL_ALREADY_ACTIVE: { tone: 'info', title: 'A call is already going on' },
  CALL_ALREADY_WAITING: { tone: 'info', title: 'This customer is already in line' },
  TOO_MANY_WAITING: { tone: 'info', title: 'Too many calls are waiting' },
  NOT_READY: { tone: 'warning', title: 'Your agent is not ready' },
  CALL_FAILED: { tone: 'danger', title: 'The call could not be placed' },
  RATE_LIMITED: { tone: 'info', title: 'Too many calls just now' },
  IDEMPOTENCY_KEY_REUSED: { tone: 'danger', title: 'Please try again' },
  FORBIDDEN: { tone: 'danger', title: 'You cannot start calls' },
}

export function refusalOf(error: unknown): Refusal {
  if (!isApiError(error)) {
    return { tone: 'danger', title: 'The call did not start', text: errorMessage(error) }
  }
  const known = BY_CODE[error.code]
  if (!known) {
    return { tone: 'danger', title: 'The call did not start', text: error.message }
  }
  const refusal: Refusal = { ...known, text: known.text ?? error.message }
  if (error.code === 'LINE_BUSY') refusal.retryAfterSeconds = error.retryAfterSeconds ?? 60
  if (error.code === 'CALL_ALREADY_ACTIVE' && typeof error.details.call_id === 'string') {
    refusal.activeCallId = error.details.call_id
  }
  if (error.code === 'CALL_ALREADY_WAITING' && typeof error.details.request_id === 'string') {
    refusal.waitingRequestId = error.details.request_id
  }
  return refusal
}
