import { describe, expect, it } from 'vitest'
import { formatCost, modelOption, perMillion, priceSource } from './model-price.ts'

const price = { input_usd_per_million: '0.18', output_usd_per_million: '0.71', as_of: '2026-12-22' }
const gpt = { id: 'openai.gpt-oss-120b-1:0', label: 'OpenAI GPT-oss 120B', price }
const unknown = { id: 'custom.x', label: 'custom.x', price: null }

describe('model prices', () => {
  it('shows the price per million tokens exactly as the server sent it', () => {
    expect(perMillion({ ...price, input_usd_per_million: '0.071' })).toBe(
      '$0.071 in / $0.71 out per 1M tokens',
    )
  })

  it('names the model with its price, or alone when the price is unknown', () => {
    expect(modelOption(gpt)).toBe('OpenAI GPT-oss 120B · $0.18 in / $0.71 out per 1M tokens')
    expect(modelOption(unknown)).toBe('custom.x')
  })

  it('says where the price comes from', () => {
    expect(priceSource(gpt)).toBe(
      'OpenAI GPT-oss 120B: $0.18 in / $0.71 out per 1M tokens, AWS Bedrock in Mumbai on 22 Dec 2026.',
    )
    expect(priceSource(unknown)).toBe('No price is known for custom.x.')
    expect(priceSource(undefined)).toBe('')
  })

  it('shows tiny costs with two significant digits and larger ones in cents', () => {
    expect(formatCost('0.00003225')).toBe('$0.000032')
    expect(formatCost('0.00000008')).toBe('$0.00000008')
    expect(formatCost('0.125')).toBe('$0.13')
    expect(formatCost('0')).toBe('$0.00')
  })
})
