export const NOTE_MIN = 5

export const NOTE_MAX = 500

export const AMOUNT_MAX_PAISE = 10_000_000

export function paiseFrom(text: string): number | null {
  const cleaned = text.replace(/[₹,\s]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  return Math.round(Number(cleaned) * 100)
}
