// The agent profile: who calls, what they say and how. Versions: one draft is edited,
// publishing makes it what calls use; earlier versions are kept, read only, and any of
// them can start a new draft.
import { useCallback, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, idempotent, ifMatch } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { AgentOptions, AgentProfile, Business } from '../../api/types'
import {
  Alert,
  Button,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Select,
  Skeleton,
  StatusBadge,
  useToast,
} from '../../components/ui'
import { INPUT_CLASSES } from '../../components/ui/Input'
import { cx } from '../../lib/cx'
import { can } from '../../lib/permissions'
import { useCurrentUser } from '../session/current-user'
import {
  AGENT_COMPARED,
  AGENT_FIELDS,
  agentBody,
  agentSchema,
  agentValues,
  LANGUAGE_LABELS,
  length,
  POLICY_LABELS,
  previewGreeting,
  SAMPLE_CUSTOMER,
  voiceKey,
  type AgentValues,
} from './agent-schema'
import { useBusinessContext } from './business-context'
import { applyFieldErrors, useBaseline } from './form-utils'
import { SaveError, UnsavedChangesGuard } from './forms'
import { businessKeys } from './queries'
import { nextSection, sectionHref } from './sections'
import { changesBetween, pickVersion, VERSION_LABELS, VERSION_TONES } from './version-utils'
import { PublishDialog, VersionList } from './Versions'

const VERSIONS_SHOWN = 50
/** The baseline of a first draft that does not exist yet (one object, not one per render). */
const UNSAVED_PROFILE = { updated_at: '' } as AgentProfile

const agentKeys = {
  options: ['agent-options'] as const,
  versions: (businessId: string) => [...businessKeys.of(businessId), 'agent-profiles'] as const,
}

function Counter({ value, max }: { value: string; max: number }) {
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

function AgentFields({
  form,
  options,
  business,
}: {
  form: UseFormReturn<AgentValues>
  options: AgentOptions
  business: Business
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
            How the agent behaves and what it must not do. The business facts go in the knowledge
            brief. <Counter value={instructions} max={limits.system_instructions} />
          </>
        }
        error={errors.system_instructions?.message}
      >
        {(control) => <Textarea {...control} {...form.register('system_instructions')} rows={10} />}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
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
            options.llm_models.length === 0
              ? 'No model is configured on the server: ask whoever runs it.'
              : undefined
          }
          error={errors.llm_model_id?.message}
        >
          {(control) => (
            <Select {...control} {...form.register('llm_model_id')}>
              {options.llm_models.map((m) => (
                <option key={m} value={m}>
                  {m}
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
    </>
  )
}

/** A form for a new first draft, or for editing or viewing a version. */
function AgentEditor({
  business,
  options,
  profile,
  published,
  hasDraft,
}: {
  business: Business
  options: AgentOptions
  profile: AgentProfile | undefined
  published: AgentProfile | undefined
  hasDraft: AgentProfile | undefined
}) {
  const me = useCurrentUser()
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [, setParams] = useSearchParams()
  const [createKey] = useState(() => crypto.randomUUID())
  const [publishing, setPublishing] = useState(false)
  const [saveFirst, setSaveFirst] = useState(false)
  const schema = agentSchema(options)
  const form = useForm<AgentValues>({
    resolver: zodResolver(schema),
    defaultValues: agentValues(options, profile),
  })
  const adopt = useCallback(
    (p: AgentProfile) => form.reset(agentValues(options, p)),
    [form, options],
  )
  const { baseRef: base, remember } = useBaseline(
    profile ?? UNSAVED_PROFILE,
    form.formState.isDirty,
    adopt,
  )

  const mode = !profile ? 'create' : profile.status === 'draft' ? 'edit' : 'view'
  const canWrite = can(me, 'admin:business:write')
  const canPublish = can(me, 'admin:config:publish')
  const versionsKey = agentKeys.versions(business.id)

  function refreshed(updated: AgentProfile) {
    // The saved version is what the next save or publish builds on, even before the
    // version list has reloaded.
    remember(updated)
    void queryClient.invalidateQueries({ queryKey: versionsKey })
    void queryClient.invalidateQueries({ queryKey: businessKeys.readiness(business.id) })
    form.reset(agentValues(options, updated))
  }

  const create = useMutation({
    mutationFn: (
      body: Parameters<typeof api.post<'/admin/businesses/{business_id}/agent-profiles'>>[1],
    ) =>
      api.post('/admin/businesses/{business_id}/agent-profiles', body, {
        path: { business_id: business.id },
        headers: idempotent(createKey),
      }),
    onSuccess: (created) => {
      refreshed(created)
      setParams({ version: created.id })
      toast({ title: `Version ${created.version_no} created as a draft` })
    },
    onError: (error) => applyFieldErrors(form, error, AGENT_FIELDS),
  })
  const save = useMutation({
    mutationFn: (values: AgentValues) =>
      api.patch('/admin/agent-profiles/{version_id}', agentBody(values), {
        path: { version_id: profile!.id },
        headers: ifMatch(base.current),
      }),
    onSuccess: (updated) => {
      refreshed(updated)
      toast({ title: 'Draft saved' })
    },
    onError: (error) => applyFieldErrors(form, error, AGENT_FIELDS),
  })
  const publish = useMutation({
    mutationFn: () =>
      api.post('/admin/agent-profiles/{version_id}/publish', undefined, {
        path: { version_id: profile!.id },
        headers: ifMatch(base.current),
      }),
    onSuccess: (done) => {
      setPublishing(false)
      refreshed(done)
      void queryClient.invalidateQueries({ queryKey: businessKeys.of(business.id) })
      if (business.status === 'draft') void navigate(sectionHref(business.id, nextSection('agent')))
      else toast({ title: `Version ${done.version_no} published` })
    },
  })

  const error = create.error ?? save.error
  const editable = mode !== 'view' && canWrite

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => {
        setSaveFirst(false)
        if (mode === 'create') create.mutate(agentBody(values))
        else if (form.formState.isDirty) save.mutate(values)
        else toast({ title: 'No changes to save' })
      })}
      className="flex max-w-form flex-col gap-5"
    >
      {profile && (
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-md font-semibold">Version {profile.version_no}</h3>
          <StatusBadge tone={VERSION_TONES[profile.status]}>
            {VERSION_LABELS[profile.status]}
          </StatusBadge>
        </div>
      )}
      {mode === 'view' && hasDraft && (
        <Alert tone="info" title={`Version ${hasDraft.version_no} is a draft.`}>
          <Link to={`?version=${hasDraft.id}`} className="font-medium text-link hover:underline">
            Open the draft
          </Link>{' '}
          to change the agent.
        </Alert>
      )}
      <SaveError
        error={error}
        onReload={() => {
          save.reset()
          form.reset(agentValues(options, base.current))
          void queryClient.invalidateQueries({ queryKey: versionsKey })
        }}
      />
      {saveFirst && (
        <Alert tone="warning" title="Save the draft before publishing.">
          Publishing uses the saved draft, not what is on the screen.
        </Alert>
      )}
      <fieldset disabled={!editable} className="flex flex-col gap-5">
        <AgentFields form={form} options={options} business={business} />
      </fieldset>
      <div className="flex flex-wrap justify-end gap-2">
        {mode === 'view' && canWrite && !hasDraft && (
          <Button
            variant="primary"
            loading={create.isPending}
            onClick={() => create.mutate({ copy_from_version_id: profile!.id })}
          >
            Create new draft from this
          </Button>
        )}
        {mode === 'edit' && canWrite && (
          <Button type="submit" loading={save.isPending}>
            Save draft
          </Button>
        )}
        {mode === 'edit' && canPublish && (
          <Button
            variant="primary"
            onClick={() => (form.formState.isDirty ? setSaveFirst(true) : setPublishing(true))}
          >
            Publish
          </Button>
        )}
        {mode === 'create' && canWrite && (
          <Button type="submit" variant="primary" loading={create.isPending}>
            Create draft
          </Button>
        )}
      </div>
      {profile && mode === 'edit' && (
        <PublishDialog
          open={publishing}
          onOpenChange={(open) => {
            setPublishing(open)
            if (!open) publish.reset()
          }}
          title={`Publish version ${profile.version_no} of the agent?`}
          firstVersion={!published}
          changes={changesBetween(published, profile, AGENT_COMPARED)}
          onPublish={() => publish.mutate()}
          pending={publish.isPending}
          error={publish.error}
        />
      )}
      <UnsavedChangesGuard dirty={form.formState.isDirty && !save.isPending && !create.isPending} />
    </form>
  )
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-md font-semibold">Agent</h2>
        <p className="text-text-muted">
          Calls use the published version. Change a draft, then publish it.
        </p>
      </div>
      {children}
    </div>
  )
}

export function AgentSection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const [params] = useSearchParams()
  const options = useQuery({
    queryKey: agentKeys.options,
    queryFn: ({ signal }) => api.get('/admin/agent-options', { signal }),
    staleTime: Infinity, // server configuration: changes only with a release
  })
  const versions = useQuery({
    queryKey: agentKeys.versions(business.id),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}/agent-profiles', {
        path: { business_id: business.id },
        query: { limit: VERSIONS_SHOWN },
        signal,
      }),
  })

  const failed = options.error ?? versions.error
  if (failed)
    return (
      <Frame>
        <ErrorState
          message={errorMessage(failed)}
          requestId={isApiError(failed) ? (failed.requestId ?? undefined) : undefined}
          onRetry={() => {
            void options.refetch()
            void versions.refetch()
          }}
        />
      </Frame>
    )
  if (!options.data || !versions.data)
    return (
      <Frame>
        <Skeleton className="h-64 w-full max-w-form" />
      </Frame>
    )

  const items = versions.data.items
  const selected = pickVersion(items, params.get('version'))
  const published = items.find((v) => v.status === 'published')
  const draft = items.find((v) => v.status === 'draft')

  if (!selected && !can(me, 'admin:business:write'))
    return (
      <Frame>
        <EmptyState title="No agent profile yet">
          Staff who can edit businesses create the first one here.
        </EmptyState>
      </Frame>
    )

  return (
    <Frame>
      {items.length > 0 && (
        <VersionList caption="Agent profile versions" versions={items} selectedId={selected?.id} />
      )}
      {!selected && (
        <p className="text-text-muted">
          No agent profile yet. Fill this in to create the first draft; it is used on calls once
          published.
        </p>
      )}
      <AgentEditor
        key={selected?.id ?? 'new'}
        business={business}
        options={options.data}
        profile={selected}
        published={published}
        hasDraft={draft}
      />
    </Frame>
  )
}
