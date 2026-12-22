import type { KnowledgeImport as Job } from '../../api/types.ts'
import { Alert, Button } from '../../components/ui/index.ts'
import { isFinished, siteName } from './import-utils.ts'

/** A running import, or a finished one whose draft waits for staff (plan H7). */
export function ImportNotice({
  latest,
  onShow,
}: {
  readonly latest: Job | null
  readonly onShow: (jobId: string) => void
}) {
  if (!latest) return null
  const site = siteName(latest.source_url)
  if (!isFinished(latest))
    return (
      <Alert
        tone="info"
        title={`Reading ${site}.`}
        action={<Button onClick={() => onShow(latest.id)}>Show progress</Button>}
      >
        The draft appears here when the import has finished.
      </Alert>
    )
  if (latest.status === 'succeeded' && latest.draft_waiting)
    return (
      <Alert
        tone="info"
        title={`A draft from ${site} is waiting.`}
        action={<Button onClick={() => onShow(latest.id)}>Review it</Button>}
      >
        The business already had a draft, so the website draft was not put in its place.
      </Alert>
    )
  return null
}
