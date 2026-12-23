import type { AgentPreview } from '../../api/types.ts'
import { formatCost } from './model-price.ts'

/** The server's limits for one test conversation (agentconfig/preview.py). */
export const MAX_MESSAGES = 30
export const MAX_MESSAGE_CHARS = 500

export type Turn = {
  readonly id: number
  readonly role: 'customer' | 'agent'
  readonly text: string
  /** Under an agent reply: how long the model took and what it read and wrote. */
  readonly meta?: string
}

type Note = NonNullable<AgentPreview['note']>

export const NOTE_LABELS: Record<Note, string> = {
  opt_out: 'The customer asked not to be called. A real call ends here.',
  goodbye: 'The agent said goodbye. A real call ends here.',
  fallback: 'The model did not answer in time, so the agent said its fallback line.',
  max_turns: 'The most replies per call was reached. A real call ends here.',
}

type Versioned = { readonly status: string }

/** The version to test first: the draft being written, else the one calls use. */
export function defaultVersion<T extends Versioned>(versions: readonly T[]): T | undefined {
  return (
    versions.find((v) => v.status === 'draft') ??
    versions.find((v) => v.status === 'published') ??
    versions[0]
  )
}

type Made = Pick<
  AgentPreview,
  'latency_ms' | 'input_tokens' | 'output_tokens' | 'model' | 'cost_usd'
>

/** "1.2 s · 8,300 tokens read, 42 written · $0.0015 · OpenAI GPT-oss 120B" */
export function replyMeta(p: Made) {
  if (!p.model && p.latency_ms === 0 && p.input_tokens === 0) {
    return 'Answered by the call rules, not the model'
  }
  const seconds = (p.latency_ms / 1000).toLocaleString('en-IN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const parts = [
    `${seconds} s`,
    `${p.input_tokens.toLocaleString('en-IN')} tokens read, ${p.output_tokens.toLocaleString('en-IN')} written`,
  ]
  if (p.cost_usd != null) parts.push(formatCost(p.cost_usd))
  if (p.model) parts.push(p.model.label)
  return parts.join(' · ')
}

/** What the server is sent: the conversation after the greeting. */
export function toMessages(turns: readonly Turn[]) {
  return turns.filter((t) => t.id !== 0).map((t) => ({ role: t.role, text: t.text }))
}
