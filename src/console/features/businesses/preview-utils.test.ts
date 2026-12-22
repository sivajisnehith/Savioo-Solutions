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
  it('shows the time and tokens of a model reply', () => {
    expect(replyMeta({ latency_ms: 1234, input_tokens: 8300, output_tokens: 42 })).toBe(
      '1.2 s · 8,300 tokens read, 42 written',
    )
  })

  it('says when the call rules answered instead of the model', () => {
    expect(replyMeta({ latency_ms: 0, input_tokens: 0, output_tokens: 0 })).toBe(
      'Answered by the call rules, not the model',
    )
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
