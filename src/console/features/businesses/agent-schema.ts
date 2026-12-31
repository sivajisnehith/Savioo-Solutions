// The agent profile form: rules (from the server's limits), labels and conversions.
import { z } from 'zod'
import { CALL_TYPE_LABEL } from '../../lib/call-types'
import type { AgentDraftBody, AgentOptions, AgentProfile, Business } from '../../api/types'

type Language = NonNullable<AgentDraftBody['default_language']>

export const LANGUAGE_LABELS: Record<string, string> = {
  'hi-IN': 'Hindi',
  'te-IN': 'Telugu',
  'ta-IN': 'Tamil',
  'kn-IN': 'Kannada',
  'ml-IN': 'Malayalam',
  'mr-IN': 'Marathi',
  'bn-IN': 'Bengali',
  'gu-IN': 'Gujarati',
  'pa-IN': 'Punjabi',
  'od-IN': 'Odia',
  'en-IN': 'English (India)',
}

export const POLICY_LABELS: Record<string, string> = {
  match_customer: "Reply in the customer's language",
  business_instructions: 'Follow the instructions below',
}

export const SAMPLE_CUSTOMER = 'Asha'

/** Characters as the server counts them (code points, not UTF-16 units). */
export function length(text: string): number {
  return [...text].length
}

const BRACED = /\{([^{}]*)\}/g

/** What is wrong with a greeting's placeholders (mirrors the server's check). */
export function greetingProblem(template: string, placeholders: readonly string[]): string | null {
  const unknown = [...template.matchAll(BRACED)]
    .map((m) => m[1] ?? '')
    .filter((name) => !placeholders.includes(name))
  if (unknown.length > 0)
    return `{${unknown[0]}} is not a placeholder. Use ${placeholders.map((p) => `{${p}}`).join(', ')}.`
  if (/[{}]/.test(template.replace(BRACED, ''))) return 'A { or } is not part of a placeholder.'
  return null
}

/** The greeting as a customer would hear it, with example values. */
export function previewGreeting(template: string, business: Business, agentName: string): string {
  const values: Record<string, string> = {
    customer_name: SAMPLE_CUSTOMER,
    business_name: business.display_name,
    agent_name: agentName || 'the agent',
  }
  return template.replace(BRACED, (whole, name: string) => values[name] ?? whole)
}

export function agentSchema(options: AgentOptions) {
  const { limits } = options
  const text = (label: string, max: number) =>
    z
      .string()
      .trim()
      .min(1, `Enter ${label}.`)
      .refine((v) => length(v) <= max, `At most ${max.toLocaleString('en-IN')} characters.`)
  return z.object({
    agent_name: text('a name for the agent', limits.agent_name),
    greeting_template: text('a greeting', limits.greeting_template).superRefine((v, ctx) => {
      const problem = greetingProblem(v, options.placeholders)
      if (problem) ctx.addIssue({ code: 'custom', message: problem })
    }),
    closing_text: text('a closing line', limits.closing_text),
    system_instructions: text('instructions', limits.system_instructions),
    default_language: z.string(),
    language_policy: z.enum(['match_customer', 'business_instructions']),
    call_type: z.enum(['enquiry', 'promotion', 'service', 'booking']),
    voice: z.string().min(1, 'Choose a voice.'),
    llm_model_id: z.string().min(1, 'Choose a model.'),
    max_turns: z
      .string()
      .trim()
      .refine(
        (v) =>
          /^\d+$/.test(v) && Number(v) >= limits.max_turns_min && Number(v) <= limits.max_turns_max,
        `A whole number from ${limits.max_turns_min} to ${limits.max_turns_max}.`,
      ),
  })
}

export type AgentValues = z.infer<ReturnType<typeof agentSchema>>

const VOICE_SEPARATOR = '/'

export function voiceKey(model: string, speaker: string): string {
  return `${model}${VOICE_SEPARATOR}${speaker}`
}

export function agentValues(options: AgentOptions, profile?: AgentProfile): AgentValues {
  const voice = options.voices[0]
  return {
    agent_name: profile?.agent_name ?? '',
    greeting_template: profile?.greeting_template ?? '',
    closing_text: profile?.closing_text ?? '',
    system_instructions: profile?.system_instructions ?? '',
    default_language: profile?.default_language ?? 'hi-IN',
    language_policy: profile?.language_policy ?? 'match_customer',
    call_type: profile?.call_type ?? 'enquiry',
    voice: profile
      ? voiceKey(profile.tts_model, profile.tts_speaker)
      : voice
        ? voiceKey(voice.tts_model, voice.tts_speaker)
        : '',
    llm_model_id: profile?.llm_model_id ?? options.llm_models[0] ?? '',
    max_turns: String(profile?.max_turns ?? 20),
  }
}

export function agentBody(values: AgentValues) {
  const cut = values.voice.indexOf(VOICE_SEPARATOR)
  return {
    agent_name: values.agent_name,
    greeting_template: values.greeting_template,
    closing_text: values.closing_text,
    system_instructions: values.system_instructions,
    // One of options.languages, which the select offers; the server checks it again.
    default_language: values.default_language as Language,
    language_policy: values.language_policy,
    call_type: values.call_type,
    tts_model: values.voice.slice(0, cut),
    tts_speaker: values.voice.slice(cut + 1),
    llm_model_id: values.llm_model_id,
    max_turns: Number(values.max_turns),
  }
}

/** API field → form field, for errors the server finds. */
export const AGENT_FIELDS = {
  agent_name: 'agent_name',
  greeting_template: 'greeting_template',
  closing_text: 'closing_text',
  system_instructions: 'system_instructions',
  default_language: 'default_language',
  language_policy: 'language_policy',
  call_type: 'call_type',
  tts_model: 'voice',
  tts_speaker: 'voice',
  llm_model_id: 'llm_model_id',
  max_turns: 'max_turns',
} as const

/** The fields compared in the publish dialog. */
export const AGENT_COMPARED: ReadonlyArray<{
  key: keyof AgentProfile
  label: string
  show?: (p: AgentProfile) => string
}> = [
  { key: 'agent_name', label: 'Agent name' },
  { key: 'greeting_template', label: 'Greeting' },
  { key: 'closing_text', label: 'Closing line' },
  { key: 'system_instructions', label: 'Instructions' },
  {
    key: 'default_language',
    label: 'Language',
    show: (p) => LANGUAGE_LABELS[p.default_language] ?? p.default_language,
  },
  {
    key: 'language_policy',
    label: 'Language choice',
    show: (p) => POLICY_LABELS[p.language_policy] ?? p.language_policy,
  },
  { key: 'call_type', label: 'Calls are for', show: (p) => CALL_TYPE_LABEL[p.call_type] },
  { key: 'tts_speaker', label: 'Voice', show: (p) => `${p.tts_speaker} (${p.tts_model})` },
  { key: 'llm_model_id', label: 'Model' },
  { key: 'max_turns', label: 'Most replies per call' },
]
