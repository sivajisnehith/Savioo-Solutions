// Dates and numbers for display: one locale and time zone for the whole app (India).
export const LOCALE = 'en-IN'
export const TIME_ZONE = 'Asia/Kolkata'

const dateTime = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  timeZoneName: 'short',
})

const dateOnly = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/** "9 Dec 2026" (India time) from an ISO timestamp; the input unchanged if unreadable. */
export function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : dateOnly.format(date)
}

/** "9 Dec 2026, 17:31:00 IST" from an ISO timestamp; the input unchanged if unreadable. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : dateTime.format(date)
}

const rupees = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'INR' })

/** "₹10.00" from an amount in paise (the API's unit for money). */
export function formatPaise(paise: number): string {
  return rupees.format(paise / 100)
}

/** "+91 98765 43210" from "+919876543210", as Indian mobiles are read aloud; other
 * numbers unchanged. */
export function formatPhone(e164: string): string {
  const indian = /^\+91(\d{5})(\d{5})$/.exec(e164)
  return indian ? `+91 ${indian[1]} ${indian[2]}` : e164
}
