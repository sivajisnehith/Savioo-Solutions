import { describe, expect, it } from 'vitest'
import { defaultVersion, replyMeta, toMessages } from './preview-utils.ts'

describe('defaultVersion', () => {
  it('prefers the draft, then the published version', () => {
    const published = { id: 'p', status: 'published' }
    const draft = { id: 'd', status: 'draft' }
    expect(defaultVersion([published, draft])).toBe(draft)
    expect(defaultVersion([{ id: 'a', status: 'archived' }, published])).toBe(published)
    expect(defaultVersion([])).toBeUndefined()
  })
})

describe('replyMeta', () => {
  const made = { latency_ms: 1234, input_tokens: 8300, output_tokens: 42 }
  const gpt = {
    id: 'openai.gpt-oss-120b-1:0',
    label: 'OpenAI GPT-oss 120B',
    price: { input_usd_per_million: '0.18', output_usd_per_million: '0.71', as_of: '2026-12-22' },
  }

  it('shows the time, tokens, cost and model of a reply', () => {
    expect(replyMeta({ ...made, model: gpt, cost_usd: '0.00152382' })).toBe(
      '1.2 s · 8,300 tokens read, 42 written · $0.0015 · OpenAI GPT-oss 120B',
    )
  })

  it('leaves out a cost that is not known', () => {
    expect(
      replyMeta({ ...made, model: { id: 'x', label: 'x', price: null }, cost_usd: null }),
    ).toBe('1.2 s · 8,300 tokens read, 42 written · x')
  })

  it('says when the call rules answered instead of the model', () => {
    expect(
      replyMeta({ latency_ms: 0, input_tokens: 0, output_tokens: 0, model: null, cost_usd: null }),
    ).toBe('Answered by the call rules, not the model')
  })
})

describe('toMessages', () => {
  it('leaves the greeting out: the server knows it', () => {
    expect(
      toMessages([
        { id: 0, role: 'agent', text: 'Hello from Pronto.' },
        { id: 1, role: 'customer', text: 'Price?' },
        { id: 2, role: 'agent', text: '499.' },
      ]),
    ).toEqual([
      { role: 'customer', text: 'Price?' },
      { role: 'agent', text: '499.' },
    ])
  })
})
