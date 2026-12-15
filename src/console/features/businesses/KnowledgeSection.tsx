// The knowledge brief: the facts the agent may use on calls, under fixed headings.
// Versions work as for the agent: edit a draft, publish it; earlier ones stay, read only.
import { useCallback, useId, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, idempotent, ifMatch } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { Business, Knowledge, KnowledgeOptions, KnowledgeSummary } from '../../api/types'
import {
  Alert,
  Button,
  EmptyState,
  ErrorState,
  Skeleton,
  StatusBadge,
  useToast,
} from '../../components/ui'
import { INPUT_CLASSES } from '../../components/ui/Input'
import { cx } from '../../lib/cx'
import { can } from '../../lib/permissions'
import { useCurrentUser } from '../session/current-user'
import { length } from './agent-schema'
import { useBusinessContext } from './business-context'
import { useBaseline } from './form-utils'
import { SaveError, UnsavedChangesGuard } from './forms'
import { briefChanges } from './knowledge-utils'
import { businessKeys } from './queries'
import { nextSection, sectionHref } from './sections'
import { pickVersion, VERSION_LABELS, VERSION_TONES } from './version-utils'
import { PublishDialog, VersionList } from './Versions'

const VERSIONS_SHOWN = 50
/** The baseline of a first draft that does not exist yet (one object, not one per render). */
const UNSAVED_VERSION = { updated_at: '' } as Knowledge

const knowledgeKeys = {
  options: ['knowledge-options'] as const,
  versions: (businessId: string) => [...businessKeys.of(businessId), 'knowledge'] as const,
  version: (id: string) => ['knowledge', id] as const,
}

function SizeMeter({ chars, options }: { chars: number; options: KnowledgeOptions }) {
  const over = chars > options.publish_max_chars
  const near = !over && chars >= options.warn_from_chars
  return (
    <span
      className={cx(
        'tabular-nums',
        over ? 'font-medium text-danger-fg' : near ? 'font-medium text-warning-fg' : undefined,
      )}
    >
      {chars.toLocaleString('en-IN')} / {options.publish_max_chars.toLocaleString('en-IN')}{' '}
      characters
      {over
        ? ': too long to publish. Shorten it; a draft can be saved.'
        : near
          ? ': close to the limit.'
          : ''}
    </span>
  )
}

function KnowledgeEditor({
  business,
  options,
  version,
  published,
  draft,
}: {
  business: Business
  options: KnowledgeOptions
  version: Knowledge | undefined
  published: KnowledgeSummary | undefined
  draft: KnowledgeSummary | undefined
}) {
  const me = useCurrentUser()
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [, setParams] = useSearchParams()
  const [createKey] = useState(() => crypto.randomUUID())
  const [text, setText] = useState(version?.content_text ?? options.template)
  const [saved, setSaved] = useState(version?.content_text ?? options.template)
  const [publishing, setPublishing] = useState(false)
  const [saveFirst, setSaveFirst] = useState(false)
  const textId = useId()
  const dirty = text !== saved
  const adopt = useCallback((k: Knowledge) => {
    setText(k.content_text)
    setSaved(k.content_text)
  }, [])
  const { baseRef, remember } = useBaseline(version ?? UNSAVED_VERSION, dirty, adopt)

  const mode = !version ? 'create' : version.status === 'draft' ? 'edit' : 'view'
  const canWrite = can(me, 'admin:business:write')
  const canPublish = can(me, 'admin:config:publish')
  const chars = length(text)

  const publishedText = useQuery({
    queryKey: knowledgeKeys.version(published?.id ?? ''),
    queryFn: ({ signal }) =>
      api.get('/admin/knowledge/{version_id}', { path: { version_id: published!.id }, signal }),
    enabled: publishing && !!published,
  })

  function refreshed(k: Knowledge) {
    remember(k)
    setText(k.content_text)
    setSaved(k.content_text)
    queryClient.setQueryData(knowledgeKeys.version(k.id), k)
    void queryClient.invalidateQueries({ queryKey: knowledgeKeys.versions(business.id) })
    void queryClient.invalidateQueries({ queryKey: businessKeys.readiness(business.id) })
  }

  const create = useMutation({
    mutationFn: (body: { content_text?: string; copy_from_version_id?: string }) =>
      api.post('/admin/businesses/{business_id}/knowledge', body, {
        path: { business_id: business.id },
        headers: idempotent(createKey),
      }),
    onSuccess: (k) => {
      refreshed(k)
      setParams({ version: k.id })
      toast({ title: `Version ${k.version_no} created as a draft` })
    },
  })
  const save = useMutation({
    mutationFn: () =>
      api.patch(
        '/admin/knowledge/{version_id}',
        { content_text: text },
        { path: { version_id: version!.id }, headers: ifMatch(baseRef.current) },
      ),
    onSuccess: (k) => {
      refreshed(k)
      toast({ title: 'Draft saved' })
    },
  })
  const publish = useMutation({
    mutationFn: () =>
      api.post('/admin/knowledge/{version_id}/publish', undefined, {
        path: { version_id: version!.id },
        headers: ifMatch(baseRef.current),
      }),
    onSuccess: (k) => {
      setPublishing(false)
      refreshed(k)
      void queryClient.invalidateQueries({ queryKey: businessKeys.of(business.id) })
      if (business.status === 'draft')
        void navigate(sectionHref(business.id, nextSection('knowledge')))
      else toast({ title: `Version ${k.version_no} published` })
    },
  })

  const editable = mode !== 'view' && canWrite
  const tooLongToSave = chars > options.draft_max_chars

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        setSaveFirst(false)
        if (tooLongToSave) return
        if (mode === 'create') create.mutate({ content_text: text })
        else if (dirty) save.mutate()
        else toast({ title: 'No changes to save' })
      }}
      className="flex max-w-form flex-col gap-5"
    >
      {version && (
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-md font-semibold">Version {version.version_no}</h3>
          <StatusBadge tone={VERSION_TONES[version.status]}>
            {VERSION_LABELS[version.status]}
          </StatusBadge>
        </div>
      )}
      {mode === 'view' && draft && (
        <Alert tone="info" title={`Version ${draft.version_no} is a draft.`}>
          <Link to={`?version=${draft.id}`} className="font-medium text-link hover:underline">
            Open the draft
          </Link>{' '}
          to change the brief.
        </Alert>
      )}
      <SaveError
        error={create.error ?? save.error}
        onReload={() => {
          save.reset()
          setText(saved)
          void queryClient.invalidateQueries({ queryKey: knowledgeKeys.version(version?.id ?? '') })
        }}
      />
      {saveFirst && (
        <Alert tone="warning" title="Save the draft before publishing.">
          Publishing uses the saved draft, not what is on the screen.
        </Alert>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={textId} className="font-medium">
          Brief
        </label>
        <textarea
          id={textId}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!editable}
          rows={24}
          spellCheck
          aria-describedby={`${textId}-size`}
          aria-invalid={tooLongToSave || undefined}
          className={cx(INPUT_CLASSES, 'h-auto py-2 font-mono text-sm leading-relaxed')}
        />
        <p id={`${textId}-size`} className="text-sm text-text-muted" aria-live="polite">
          {tooLongToSave ? (
            <span className="font-medium text-danger-fg">
              {chars.toLocaleString('en-IN')} characters: a draft holds at most{' '}
              {options.draft_max_chars.toLocaleString('en-IN')}.
            </span>
          ) : (
            <SizeMeter chars={chars} options={options} />
          )}
        </p>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {mode === 'view' && canWrite && !draft && (
          <Button
            variant="primary"
            loading={create.isPending}
            onClick={() => create.mutate({ copy_from_version_id: version!.id })}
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
            onClick={() => (dirty ? setSaveFirst(true) : setPublishing(true))}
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
      {version && mode === 'edit' && (
        <PublishDialog
          open={publishing}
          onOpenChange={(open) => {
            setPublishing(open)
            if (!open) publish.reset()
          }}
          title={`Publish version ${version.version_no} of the brief?`}
          firstVersion={!published}
          changes={
            publishedText.data
              ? briefChanges(publishedText.data.content_text, saved, options.headings)
              : []
          }
          onPublish={() => publish.mutate()}
          pending={publish.isPending}
          error={publish.error ?? publishedText.error}
        >
          <p>
            {published
              ? `${published.content_chars.toLocaleString('en-IN')} characters now, ${chars.toLocaleString('en-IN')} after publishing.`
              : `${chars.toLocaleString('en-IN')} characters.`}
          </p>
          {published && publishedText.isPending && <Skeleton className="h-24 w-full" />}
        </PublishDialog>
      )}
      <UnsavedChangesGuard dirty={dirty && !save.isPending && !create.isPending} />
    </form>
  )
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-md font-semibold">Knowledge</h2>
        <p className="text-text-muted">
          What the agent knows about the business: products, prices, offers, hours. Write it as it
          should be spoken. Calls use the published version.
        </p>
      </div>
      {children}
    </div>
  )
}

export function KnowledgeSection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const [params] = useSearchParams()
  const options = useQuery({
    queryKey: knowledgeKeys.options,
    queryFn: ({ signal }) => api.get('/admin/knowledge-options', { signal }),
    staleTime: Infinity,
  })
  const versions = useQuery({
    queryKey: knowledgeKeys.versions(business.id),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}/knowledge', {
        path: { business_id: business.id },
        query: { limit: VERSIONS_SHOWN },
        signal,
      }),
  })
  const items = versions.data?.items ?? []
  const selected = pickVersion(items, params.get('version'))
  const full = useQuery({
    queryKey: knowledgeKeys.version(selected?.id ?? ''),
    queryFn: ({ signal }) =>
      api.get('/admin/knowledge/{version_id}', { path: { version_id: selected!.id }, signal }),
    enabled: !!selected,
  })

  const failed = options.error ?? versions.error ?? full.error
  if (failed)
    return (
      <Frame>
        <ErrorState
          message={errorMessage(failed)}
          requestId={isApiError(failed) ? (failed.requestId ?? undefined) : undefined}
          onRetry={() => {
            void options.refetch()
            void versions.refetch()
            void full.refetch()
          }}
        />
      </Frame>
    )
  if (!options.data || !versions.data || (selected && !full.data))
    return (
      <Frame>
        <Skeleton className="h-96 w-full max-w-form" />
      </Frame>
    )

  if (!selected && !can(me, 'admin:business:write'))
    return (
      <Frame>
        <EmptyState title="No knowledge brief yet">
          Staff who can edit businesses write the first one here.
        </EmptyState>
      </Frame>
    )

  return (
    <Frame>
      {items.length > 0 && (
        <VersionList caption="Knowledge versions" versions={items} selectedId={selected?.id} />
      )}
      {!selected && (
        <p className="text-text-muted">
          No brief yet. Fill in the headings below and create the first draft.
        </p>
      )}
      <KnowledgeEditor
        key={selected?.id ?? 'new'}
        business={business}
        options={options.data}
        version={full.data}
        published={items.find((v) => v.status === 'published')}
        draft={items.find((v) => v.status === 'draft')}
      />
    </Frame>
  )
}
