// How model prices read on screen. The server sends exact decimal strings (US dollars,
// as Bedrock bills them); per-million prices are shown as sent, never rounded.
import type { LlmModel } from '../../api/types.ts'
import { formatDate } from '../../lib/format.ts'

type Price = NonNullable<LlmModel['price']>

/** "$0.18 in / $0.71 out per 1M tokens" */
export function perMillion(price: Price): string {
  return `$${price.input_usd_per_million} in / $${price.output_usd_per_million} out per 1M tokens`
}

/** A model as an option in a list: its name, then its price when known. */
export function modelOption(model: LlmModel): string {
  return model.price ? `${model.label} · ${perMillion(model.price)}` : model.label
}

/** Where the price comes from, for a hint under the list. */
export function priceSource(model: LlmModel | undefined): string {
  if (!model) return ''
  if (!model.price) return `No price is known for ${model.label}.`
  return `${model.label}: ${perMillion(model.price)}, AWS Bedrock in Mumbai on ${formatDate(model.price.as_of)}.`
}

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
