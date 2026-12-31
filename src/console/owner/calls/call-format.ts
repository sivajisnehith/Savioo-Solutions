import { formatRupees } from '../../lib/billing'
// Pure helpers for the owner's call screens.
import type { CallStarted, OwnerCall } from '../../api/types'

const SEPARATORS = /[\s\-().]/g
const INDIA_MOBILE = /^\+91[6-9]\d{9}$/

/** "+919876543210" from any common way of writing an Indian mobile ("98765 43210",
 * "+91 98765-43210", "09876543210", "919876543210"), else null. The same rule as the
 * server (domain/leads.py normalize_india_mobile), so the form refuses what it would. */
export function normalizeIndiaMobile(raw: string): string | null {
  const digits = raw.trim().replace(SEPARATORS, '')
  let candidate: string
  if (digits.startsWith('+')) candidate = digits
  else if (digits.length === 12 && digits.startsWith('91')) candidate = `+${digits}`
  else if (digits.length === 11 && digits.startsWith('0')) candidate = `+91${digits.slice(1)}`
  else if (digits.length === 10) candidate = `+91${digits}`
  else return null
  return INDIA_MOBILE.test(candidate) ? candidate : null
}

/** "ending 3210" from the server's masked number ("*********3210"). */
export function phoneEnding(masked: string): string {
  const visible = masked.replace(/\*/g, '')
  return visible ? `ending ${visible}` : 'number hidden'
}

export const STATUS_LABEL: Record<OwnerCall['status'], string> = {
  dialling: 'Dialling',
  ringing: 'Ringing',
  talking: 'Talking',
  ended: 'Ended',
}

/** "2 min 5 s", "45 s": a wait the owner reads at a glance. */
export function formatWait(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds))
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  if (minutes === 0) return `${rest} s`
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`
}

export const OUTCOME_LABEL: Record<NonNullable<OwnerCall['outcome']>, string> = {
  answered: 'Answered',
  opted_out: 'Asked not to be called again',
  not_answered: 'Not answered',
  busy: 'Their line was busy',
  cut_off: 'Cut off',
  failed: 'Could not connect',
}

export const OUTCOME_TONE = {
  answered: 'success',
  opted_out: 'warning',
  not_answered: 'neutral',
  busy: 'neutral',
  cut_off: 'warning',
  failed: 'danger',
} as const

/** "0:07", "12:34", "1:02:03": a running call or a call's length. */
export function formatClock(totalSeconds: number): string {
  const whole = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(whole / 3600)
  const m = Math.floor((whole % 3600) / 60)
  const s = String(whole % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** "3 min 5 s" for a finished call's length, read rather than glanced at. */
export function formatDuration(seconds: number): string {
  return formatWait(seconds)
}

const callTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

/** "13 Dec, 10:31 am" (India time), for lists of calls. */
export function formatCallTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : callTime.format(date)
}

export const SOURCE_LABEL: Record<OwnerCall['source'], string> = {
  owner: 'From this app',
  lead_form: 'From your website form',
  campaign: 'From a list you uploaded',
  operator: 'A test call by Savioo',
}

/** What a call cost, for its own page: the charge once it is written (moments after the
 * call ends), "Not charged" for unanswered calls; null while it is going on. */
export function callCost(
  call: Pick<OwnerCall, 'status' | 'duration_seconds' | 'charge_paise'>,
): string | null {
  if (call.status !== 'ended') return null
  if (call.charge_paise !== null) return formatRupees(call.charge_paise)
  return call.duration_seconds ? 'Being worked out' : 'Not charged'
}

/** The call as GET /calls/active will report it, so the card shows at once. */
export function asLiveCall(started: CallStarted, callId: string): OwnerCall {
  return {
    call_id: callId,
    status: started.status,
    outcome: null,
    source: 'owner',
    customer_name: started.customer_name,
    phone_masked: started.phone_masked,
    created_at: started.created_at,
    answered_at: null,
    ended_at: null,
    duration_seconds: null,
    charge_paise: null,
    summary: null,
    poll_after_ms: started.poll_after_ms,
  }
}
