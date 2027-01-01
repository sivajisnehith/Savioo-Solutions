// How a reply's cost reads on screen. The server sends exact decimal strings (US dollars).
const SMALL_USD = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'USD',
  maximumSignificantDigits: 2,
})
const USD = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'USD' })

/** One reply's cost: "$0.000032" (two significant digits below a cent), "$0.12" above. */
export function formatCost(usd: string): string {
  const amount = Number(usd) // display only: the exact value stays the server's
  if (!Number.isFinite(amount)) return `$${usd}`
  return amount !== 0 && amount < 0.01 ? SMALL_USD.format(amount) : USD.format(amount)
}
