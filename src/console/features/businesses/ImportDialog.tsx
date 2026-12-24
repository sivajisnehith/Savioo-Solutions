import { useEffect, useRef, useState } from 'react'
import type { KnowledgeSummary, LlmModel } from '../../api/types.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { Alert, Button, DialogClose, DialogContent, Skeleton } from '../../components/ui/index.ts'
import {
  useImportFinished,
  useImportJob,
  useStartImport,
  useUseImportDraft,
} from './import-queries.ts'
import { isFinished } from './import-utils.ts'
import { ImportForm } from './ImportForm.tsx'
import { ImportProgress } from './ImportProgress.tsx'
import { ImportResult } from './ImportResult.tsx'

type Props = {
  readonly businessId: string
  /** An import to show (one still running, or a draft waiting); none starts a new one. */
  readonly jobId: string | undefined
  readonly draft: KnowledgeSummary | undefined
  readonly models: readonly LlmModel[]
  readonly onOpenVersion: (versionId: string) => void
  readonly onLoadText: (text: string) => void
}

/** Import from website (plan F-1, F-2): start, follow the steps, then use the draft. Put it
 * inside an open <Dialog>; closing it never stops an import. */
export function ImportDialog(props: Props) {
  const [jobId, setJobId] = useState(props.jobId)
  const start = useStartImport(props.businessId)
  const job = useImportJob(jobId)
  const use = useUseImportDraft(props.businessId)
  useRefreshWhenFinished(props.businessId, job.data)

  const running = job.data && !isFinished(job.data)
  return (
    <DialogContent
      title="Import from website"
      description={running ? 'You can close this window: the import keeps running.' : undefined}
    >
      {!jobId && (
        <ImportForm
          models={props.models}
          pending={start.isPending}
          error={start.error}
          onStart={(url, model) =>
            start.mutate({ url, model_id: model }, { onSuccess: (j) => setJobId(j.id) })
          }
        />
      )}
      {jobId && job.error && <JobError error={job.error} onRetry={() => void job.refetch()} />}
      {jobId && !job.data && !job.error && <Skeleton className="h-24 w-full" />}
      {job.data && !isFinished(job.data) && <ImportProgress job={job.data} />}
      {job.data && isFinished(job.data) && (
        <ImportResult
          job={job.data}
          draft={props.draft}
          replacing={use.isPending}
          replaceError={use.error}
          actions={{
            onOpenVersion: props.onOpenVersion,
            onLoadText: props.onLoadText,
            onRestart: () => {
              start.reset()
              setJobId(undefined)
            },
            onReplace: () =>
              use.mutate(
                { jobId: job.data.id, draft: props.draft },
                { onSuccess: (version) => props.onOpenVersion(version.id) },
              ),
          }}
        />
      )}
      {running && (
        <div className="flex justify-end">
          <DialogClose asChild>
            <Button>Close</Button>
          </DialogClose>
        </div>
      )}
    </DialogContent>
  )
}

function JobError({ error, onRetry }: { readonly error: unknown; readonly onRetry: () => void }) {
  return (
    <Alert
      tone="danger"
      title="The import’s progress could not be loaded."
      action={<Button onClick={onRetry}>Retry</Button>}
    >
      {errorMessage(error)}
      {isApiError(error) && error.requestId && ` Reference: ${error.requestId}`}
    </Alert>
  )
}

/** Once a job is seen finishing, the versions list and readiness are stale: refresh them. */
function useRefreshWhenFinished(
  businessId: string,
  job: Parameters<ReturnType<typeof useImportFinished>>[0] | undefined,
) {
  const finished = useImportFinished(businessId)
  const seen = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (!job || !isFinished(job) || seen.current === job.id) return
    seen.current = job.id
    finished(job)
  }, [job, finished])
}
