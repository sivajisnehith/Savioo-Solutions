import { AgentModelFields } from './AgentModelFields.tsx'
import { useRef, type ComponentProps } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import type { AgentOptions, Business } from '../../api/types.ts'
import { Button, Field, Input } from '../../components/ui/index.ts'
import { INPUT_CLASSES } from '../../components/ui/Input.tsx'
import { cx } from '../../lib/cx.ts'
import { length, previewGreeting, SAMPLE_CUSTOMER, type AgentValues } from './agent-schema.ts'

function Counter({ value, max }: { readonly value: string; readonly max: number }) {
  const n = length(value)
  return (
    <span className={cx('tabular-nums', n > max ? 'font-medium text-danger-fg' : undefined)}>
      {n.toLocaleString('en-IN')} / {max.toLocaleString('en-IN')}
    </span>
  )
}

function Textarea({ rows, className, ...rest }: ComponentProps<'textarea'>) {
  return <textarea rows={rows} className={cx(INPUT_CLASSES, 'h-auto py-2', className)} {...rest} />
}

export function AgentFields({
  form,
  options,
  business,
}: {
  readonly form: UseFormReturn<AgentValues>
  readonly options: AgentOptions
  readonly business: Business
}) {
  const errors = form.formState.errors
  const [agentName, greeting, closing, instructions] = useWatch({
    control: form.control,
    name: ['agent_name', 'greeting_template', 'closing_text', 'system_instructions'],
  })
  const greetingRef = useRef<HTMLTextAreaElement | null>(null)
  const { ref: registerGreeting, ...greetingField } = form.register('greeting_template')
  const limits = options.limits

  function insert(placeholder: string) {
    const el = greetingRef.current
    const token = `{${placeholder}}`
    const current = form.getValues('greeting_template')
    const at = el ? el.selectionStart : current.length
    const end = el ? el.selectionEnd : current.length
    form.setValue('greeting_template', current.slice(0, at) + token + current.slice(end), {
      shouldDirty: true,
      shouldValidate: form.formState.isSubmitted,
    })
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(at + token.length, at + token.length)
    })
  }

  return (
    <>
      <Field
        label="Agent name"
        hint={<Counter value={agentName} max={limits.agent_name} />}
        error={errors.agent_name?.message}
      >
        {(control) => <Input {...control} {...form.register('agent_name')} />}
      </Field>

      <Field
        label="Greeting"
        hint={
          <span className="flex flex-col gap-2">
            <span>
              The first thing the agent says.{' '}
              <Counter value={greeting} max={limits.greeting_template} />
            </span>
          </span>
        }
        error={errors.greeting_template?.message}
      >
        {(control) => (
          <div className="flex flex-col gap-2">
            <Textarea
              {...control}
              {...greetingField}
              ref={(el) => {
                registerGreeting(el)
                greetingRef.current = el
              }}
              rows={3}
            />
            <fieldset className="flex flex-wrap gap-2">
              <legend className="sr-only">Insert a placeholder</legend>
              {options.placeholders.map((p) => (
                <Button key={p} size="sm" onClick={() => insert(p)} aria-label={`Insert {${p}}`}>
                  <code className="font-mono text-sm">{`{${p}}`}</code>
                </Button>
              ))}
            </fieldset>
          </div>
        )}
      </Field>
      <div className="flex flex-col gap-1 rounded-md border border-border bg-subtle px-3 py-2">
        <span className="text-sm text-text-muted">
          Preview, for a customer called {SAMPLE_CUSTOMER}
        </span>
        <p aria-live="polite" lang={form.getValues('default_language')}>
          {greeting.trim() ? previewGreeting(greeting, business, agentName) : '—'}
        </p>
      </div>

      <Field
        label="Closing line"
        hint={<Counter value={closing} max={limits.closing_text} />}
        error={errors.closing_text?.message}
      >
        {(control) => <Textarea {...control} {...form.register('closing_text')} rows={2} />}
      </Field>

      <Field
        label="Instructions"
        hint={
          <>
            What the agent should do on the call, step by step, and what it must never do. How it
            talks is taken care of. The business facts go in the knowledge brief.{' '}
            <Counter value={instructions} max={limits.system_instructions} />
          </>
        }
        error={errors.system_instructions?.message}
      >
        {(control) => <Textarea {...control} {...form.register('system_instructions')} rows={10} />}
      </Field>

      <AgentModelFields form={form} options={options} />
    </>
  )
}
