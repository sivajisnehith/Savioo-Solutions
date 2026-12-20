import { requireVersion } from './version-utils.ts'
import { Link } from 'react-router'
import type { AgentOptions, AgentProfile, Business } from '../../api/types.ts'
import { Alert, Button, StatusBadge } from '../../components/ui/index.ts'
import { AGENT_COMPARED, agentBody, agentValues } from './agent-schema.ts'
import { SaveError, UnsavedChangesGuard } from './forms.tsx'
import { changesBetween, VERSION_LABELS, VERSION_TONES } from './version-utils.ts'
import { PublishDialog } from './Versions.tsx'
import { AgentFields } from './AgentFields.tsx'
import { useAgentEditor } from './useAgentEditor.ts'

export function AgentEditor({
  business,
  options,
  profile,
  published,
  hasDraft,
}: {
  readonly business: Business
  readonly options: AgentOptions
  readonly profile: AgentProfile | undefined
  readonly published: AgentProfile | undefined
  readonly hasDraft: AgentProfile | undefined
}) {
  const {
    toast,
    queryClient,
    publishing,
    setPublishing,
    saveFirst,
    setSaveFirst,
    form,
    base,
    mode,
    canWrite,
    canPublish,
    versionsKey,
    create,
    save,
    publish,
    error,
    editable,
  } = useAgentEditor({ business, options, profile, published, hasDraft })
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
            onClick={() => create.mutate({ copy_from_version_id: requireVersion(profile).id })}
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
