// What someone typed in the price form, checked before it is sent. The server checks again.
import type { NewPriceBody } from '../../api/types.ts'
import { NOTE_MIN, paiseFrom } from './adjustment-values.ts'

export const RATE_MAX_PAISE = 100_000

export type PriceValues = {
  readonly usePlan: boolean
  readonly rate: string
  readonly later: boolean
  readonly starts: string
  readonly offer: boolean
  readonly ends: string
  readonly reason: string
  readonly acceptBelowCost: boolean
}

export type PriceErrors = Partial<Record<'rate' | 'starts' | 'ends' | 'reason' | 'accept', string>>

export const EMPTY_PRICE: PriceValues = {
  usePlan: false,
  rate: '',
  later: false,
  starts: '',
  offer: false,
  ends: '',
  reason: '',
  acceptBelowCost: false,
}

/** Paise per minute from the rate field; undefined while it is not a price. */
export function ratePaise(values: PriceValues): number | null | undefined {
  if (values.usePlan) return null
  const paise = paiseFrom(values.rate)
  return paise === null || paise > RATE_MAX_PAISE ? undefined : paise
}

/** An instant from a date-and-time field, which is India time; null if empty or not one. */
export function fromIndiaTime(local: string): string | null {
  const at = new Date(`${local}:00+05:30`)
  return local === '' || Number.isNaN(at.getTime()) ? null : at.toISOString()
}

function dateErrors(values: PriceValues, now: Date): PriceErrors {
  const errors: PriceErrors = {}
  const starts = values.later ? fromIndiaTime(values.starts) : null
  if (values.later && (starts === null || starts <= now.toISOString())) {
    errors.starts = 'Choose a time that is still to come.'
  }
  if (!values.offer) return errors
  const ends = fromIndiaTime(values.ends)
  if (ends === null || ends <= (starts ?? now.toISOString())) {
    errors.ends = 'Choose a time after the price starts.'
  }
  return errors
}

export function priceErrors(values: PriceValues, belowCost: boolean, now: Date): PriceErrors {
  const errors = dateErrors(values, now)
  if (ratePaise(values) === undefined) errors.rate = 'Enter a price from ₹0 to ₹1,000 per minute.'
  if (values.reason.trim().length < NOTE_MIN) errors.reason = 'Say why, in a few words.'
  if (belowCost && !values.acceptBelowCost) errors.accept = 'Confirm the loss, or raise the price.'
  return errors
}

export function priceBody(values: PriceValues, paise: number | null): NewPriceBody {
  return {
    rate_paise_per_minute: paise,
    reason: values.reason.trim(),
    starts_at: values.later ? fromIndiaTime(values.starts) : null,
    ends_at: values.offer ? fromIndiaTime(values.ends) : null,
    accept_below_cost: values.acceptBelowCost,
  }
}
