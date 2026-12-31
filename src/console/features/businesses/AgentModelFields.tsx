import type { UseFormReturn } from 'react-hook-form'
import type { AgentOptions } from '../../api/types.ts'
import { Field, Input, Select } from '../../components/ui/index.ts'
import { CALL_TYPE_LABEL, CALL_TYPES } from '../../lib/call-types.ts'
import { LANGUAGE_LABELS, POLICY_LABELS, voiceKey, type AgentValues } from './agent-schema.ts'
import { modelOption, priceSource } from './model-price.ts'

export function AgentModelFields({
  form,
  options,
}: {
  readonly form: UseFormReturn<AgentValues>
  readonly options: AgentOptions
}) {
  const errors = form.formState.errors
  const limits = options.limits
  const chosen = options.llm_model_options.find((m) => m.id === form.watch('llm_model_id'))
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field
        label="Calls are for"
        hint="Decides what the summary of each call looks for. It does not change how the agent talks."
        error={errors.call_type?.message}
      >
        {(control) => (
          <Select {...control} {...form.register('call_type')}>
            {CALL_TYPES.map((type) => (
              <option key={type} value={type}>
                {CALL_TYPE_LABEL[type]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Language" error={errors.default_language?.message}>
        {(control) => (
          <Select {...control} {...form.register('default_language')}>
            {options.languages.map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_LABELS[code] ?? code}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Language choice" error={errors.language_policy?.message}>
        {(control) => (
          <Select {...control} {...form.register('language_policy')}>
            {options.language_policies.map((p) => (
              <option key={p} value={p}>
                {POLICY_LABELS[p] ?? p}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Voice" error={errors.voice?.message}>
        {(control) => (
          <Select {...control} {...form.register('voice')}>
            {options.voices.map((v) => (
              <option
                key={voiceKey(v.tts_model, v.tts_speaker)}
                value={voiceKey(v.tts_model, v.tts_speaker)}
              >
                {v.tts_speaker} ({v.tts_model})
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field
        label="Model"
        hint={
          options.llm_model_options.length === 0
            ? 'No model is configured on the server: ask whoever runs it.'
            : `Answers this agent’s calls and its tests. ${priceSource(chosen)}`
        }
        error={errors.llm_model_id?.message}
      >
        {(control) => (
          <Select {...control} {...form.register('llm_model_id')}>
            {options.llm_model_options.map((m) => (
              <option key={m.id} value={m.id}>
                {modelOption(m)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field
        label="Most replies per call"
        hint={`${limits.max_turns_min} to ${limits.max_turns_max}. The call ends politely after this.`}
        error={errors.max_turns?.message}
      >
        {(control) => <Input {...control} {...form.register('max_turns')} inputMode="numeric" />}
      </Field>
    </div>
  )
}
