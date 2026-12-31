import type { CostItem } from '../../api/types.ts'

export const COST_LABELS: Record<CostItem, string> = {
  phone_minute: 'Phone, per started minute',
  stt_minute: 'Listening, per minute',
  tts_1000_characters: 'Voice, per 1,000 characters',
  llm_input_million: 'AI model input, per million tokens',
  llm_output_million: 'AI model output, per million tokens',
}

export const COST_ITEMS = Object.keys(COST_LABELS) as CostItem[]

export function needsModel(item: CostItem): boolean {
  return item !== 'phone_minute' && item !== 'stt_minute'
}

const SHORT: Record<string, string> = {
  phone_minute: 'phone',
  stt_minute: 'listening',
  tts_1000_characters: 'voice',
  llm_input_million: 'AI input',
  llm_output_million: 'AI output',
}

/** "voice (sonic-3.6)" from the server's "tts_1000_characters:sonic-3.6". */
export function describeCost(missing: string): string {
  const cut = missing.indexOf(':')
  if (cut === -1) return SHORT[missing] ?? missing
  const item = missing.slice(0, cut)
  return `${SHORT[item] ?? item} (${missing.slice(cut + 1)})`
}
