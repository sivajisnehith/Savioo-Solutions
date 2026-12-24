import { requireVersion } from './version-utils.ts'
import { Link } from 'react-router'
import type { Business, Knowledge, KnowledgeOptions, KnowledgeSummary } from '../../api/types.ts'
import { Alert, Button, Skeleton, StatusBadge } from '../../components/ui/index.ts'
import { INPUT_CLASSES } from '../../components/ui/Input.tsx'
import { cx } from '../../lib/cx.ts'
import { SaveError, UnsavedChangesGuard } from './forms.tsx'
import { briefChanges } from './knowledge-utils.ts'
import { VERSION_LABELS, VERSION_TONES } from './version-utils.ts'
import { PublishDialog } from './Versions.tsx'
import { SizeMeter } from './KnowledgeSizeMeter.tsx'
import { useKnowledgeEditor } from './useKnowledgeEditor.ts'
import { NotFoundNotice } from './NotFoundNotice.tsx'
import { knowledgeKeys } from './knowledge-queries.ts'

export function KnowledgeEditor({
  business,
  options,
  version,
  published,
  draft,
  initialText,
}: {
  readonly business: Business
  readonly options: KnowledgeOptions
  readonly version: Knowledge | undefined
  readonly initialText?: string | undefined
  readonly published: KnowledgeSummary | undefined
  readonly draft: KnowledgeSummary | undefined
}) {
  const {
    toast,
    queryClient,
    text,
    setText,
    saved,
    publishing,
    setPublishing,
    saveFirst,
    setSaveFirst,
    textId,
    dirty,
    mode,
    canWrite,
    canPublish,
    chars,
    publishedText,
    create,
    save,
    publish,
    editable,
    tooLongToSave,
  } = useKnowledgeEditor({ business, options, version, published, draft, initialText })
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
      {editable && <NotFoundNotice text={text} headings={options.headings} textareaId={textId} />}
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
            onClick={() => create.mutate({ copy_from_version_id: requireVersion(version).id })}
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
