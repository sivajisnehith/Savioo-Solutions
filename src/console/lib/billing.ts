// Billing figures for display, shared by the owner app and the staff console. The server
// does all charging; these only explain the numbers it sends (amounts are integer paise).
import type { components } from '../api/schema'
import { LOCALE, TIME_ZONE } from './format'

type RatePlan = components['schemas']['RatePlanOut']

/** A calendar month as the API names it: "2026-12". */
export type Month = string

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/

export function isMonth(value: string | null | undefined): value is Month {
  return !!value && MONTH_PATTERN.test(value)
}

/** The month it is now in India (billing months are calendar months in IST). */
export function currentMonth(now: Date = new Date()): Month {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now)
  const year = parts.find((p) => p.type === 'year')?.value ?? '1970'
  const month = parts.find((p) => p.type === 'month')?.value ?? '01'
  return `${year}-${month}`
}

/** The month asked for in an address (?month=2026-11), or the current one: never a
 * month that has not started. */
export function monthOrCurrent(value: string | null, now: Date = new Date()): Month {
  const current = currentMonth(now)
  return isMonth(value) && value <= current ? value : current
}

/** The month `by` months after (or before, if negative) `month`. */
export function shiftMonth(month: Month, by: number): Month {
  const [year, m] = month.split('-').map(Number) as [number, number]
  const index = year * 12 + (m - 1) + by
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}

const monthName = new Intl.DateTimeFormat(LOCALE, {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
})

/** "December 2026". */
export function formatMonth(month: Month): string {
  const [year, m] = month.split('-').map(Number) as [number, number]
  return monthName.format(new Date(Date.UTC(year, m - 1, 1)))
}

/** "₹10 per started minute" or "₹10 per minute, rounded up to the next 10 seconds". */
export function describeRate(plan: RatePlan): string {
  const rate = formatRupees(plan.rate_paise_per_minute)
  if (plan.pulse_seconds === 60) return `${rate} per started minute`
  if (plan.pulse_seconds === 1) return `${rate} per minute, charged per second`
  return `${rate} per minute, rounded up to the next ${plan.pulse_seconds} seconds`
}

const wholeRupees = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})
const withPaise = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'INR' })

/** "₹10", "₹1,250.50", "-₹20": paise only when there are some. */
export function formatRupees(paise: number): string {
  return (paise % 100 === 0 ? wholeRupees : withPaise).format(paise / 100)
}

/** "+₹500" / "-₹30": a ledger entry's effect on the balance; the sign is never colour alone. */
export function formatSignedRupees(paise: number): string {
  return paise > 0 ? `+${formatRupees(paise)}` : formatRupees(paise)
}

/** Whole minutes of calls the balance pays for (as the server works it out, before its
 * safety margin); null on a free plan. Mirrors billing.rating.affordable_seconds. */
export function minutesAffordable(balancePaise: number, plan: RatePlan): number | null {
  if (plan.rate_paise_per_minute === 0) return null
  const pulses = Math.floor(
    (Math.max(balancePaise, 0) * 60) / (plan.pulse_seconds * plan.rate_paise_per_minute),
  )
  return Math.floor((pulses * plan.pulse_seconds) / 60)
}

// The server's rule (billing.rating): a call needs credit for 30 s plus a 15 s margin.
const SHORTEST_CALL_SECONDS = 30 + 15

/** The smallest balance that can start a call: ₹8.34 on the Standard plan. */
export function minimumBalancePaise(plan: RatePlan): number {
  const pulses = Math.ceil(SHORTEST_CALL_SECONDS / plan.pulse_seconds)
  return Math.ceil((pulses * plan.pulse_seconds * plan.rate_paise_per_minute) / 60)
}

export const RECHARGE_MIN_RUPEES = 100
export const RECHARGE_MAX_RUPEES = 50_000

/** Paise from what someone typed as whole rupees ("1,000" or "₹500"), or why not. */
export function parseRupees(
  text: string,
  { min, max }: { min: number; max: number },
): { paise: number } | { error: string } {
  const cleaned = text.replace(/[₹,\s]/g, '')
  if (cleaned === '') return { error: 'Enter an amount.' }
  if (!/^\d+$/.test(cleaned)) return { error: 'Enter whole rupees, without paise.' }
  const rupees = Number(cleaned)
  if (rupees < min || rupees > max) {
    return {
      error: `Enter an amount from ${formatRupees(min * 100)} to ${formatRupees(max * 100)}.`,
    }
  }
  return { paise: rupees * 100 }
}
