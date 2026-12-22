import type { KnowledgeImport, KnowledgeSummary } from '../../api/types.ts'
import { errorMessage } from '../../api/errors.ts'
import { Alert, Button, DialogClose } from '../../components/ui/index.ts'

type ErrorCode = NonNullable<KnowledgeImport['error_code']>

const FAILURE_TITLES: Record<ErrorCode, string> = {
  URL_NOT_ALLOWED: 'This address cannot be read.',
  FETCH_FAILED: 'The website could not be read.',
  EXTRACTION_EMPTY: 'Very little text was found.',
  DRAFT_FAILED: 'The model could not write a draft.',
  INTERRUPTED: 'The server restarted during the import.',
  INTERNAL: 'The import failed.',
}

function sectionsLine(job: KnowledgeImport): string {
  const n = job.sections_not_found.length
  if (n === 0) return 'Every section has text from the website. Read it before publishing.'
  return `${n} ${n === 1 ? 'section needs' : 'sections need'} your input: ${job.sections_not_found.join(', ')}.`
}

type Actions = {
  readonly onOpenVersion: (versionId: string) => void
  readonly onLoadText: (text: string) => void
  readonly onRestart: () => void
  readonly onReplace: () => void
}

export function ImportResult({
  job,
  draft,
  replacing,
  replaceError,
  actions,
}: {
  readonly job: KnowledgeImport
  readonly draft: KnowledgeSummary | undefined
  readonly replacing: boolean
  readonly replaceError: unknown
  readonly actions: Actions
}) {
  if (job.status === 'failed') return <Failed job={job} actions={actions} />
  const versionId = job.knowledge_version_id
  if (versionId)
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="success" title="The draft is ready.">
          {sectionsLine(job)}
        </Alert>
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button>Close</Button>
          </DialogClose>
          <Button variant="primary" onClick={() => actions.onOpenVersion(versionId)}>
            Open the draft
          </Button>
        </div>
      </div>
    )
  return (
    <div className="flex flex-col gap-4">
      <p>
        {draft
          ? `This business already has a draft (version ${draft.version_no}). Replace its text with the website draft? The text in it now is not kept.`
          : 'The website draft is ready. Use it as the business’s knowledge draft?'}
      </p>
      <p className="text-text-muted">{sectionsLine(job)}</p>
      {replaceError !== null && replaceError !== undefined && (
        <Alert tone="danger" title="The draft was not replaced.">
          {errorMessage(replaceError)}
        </Alert>
      )}
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button>{draft ? 'Keep my draft' : 'Not now'}</Button>
        </DialogClose>
        <Button variant="primary" loading={replacing} onClick={actions.onReplace}>
          {draft ? 'Replace draft' : 'Use the website draft'}
        </Button>
      </div>
    </div>
  )
}

function Failed({ job, actions }: { readonly job: KnowledgeImport; readonly actions: Actions }) {
  const found = job.extracted_text
  return (
    <div className="flex flex-col gap-4">
      <Alert tone="danger" title={FAILURE_TITLES[job.error_code ?? 'INTERNAL']}>
        {job.error_detail}
      </Alert>
      <div className="flex flex-wrap justify-end gap-2">
        <Button onClick={actions.onRestart}>Try another address</Button>
        {found ? (
          <Button variant="primary" onClick={() => actions.onLoadText(found)}>
            Load the found text into the editor
          </Button>
        ) : (
          <DialogClose asChild>
            <Button variant="primary">Write it myself</Button>
          </DialogClose>
        )}
      </div>
    </div>
  )
}
