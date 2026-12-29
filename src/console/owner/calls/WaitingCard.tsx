// A call that waits for a free line: its place, and a way out. Once it rings, the page
// follows the call itself (onCalled).
import { useEffect } from 'react'
import { errorMessage } from '../../api/errors'
import type { CallRequest } from '../../api/types'
import { Alert, Button, Skeleton } from '../../components/ui'
import { phoneEnding } from './call-format'
import { useCallRequest, useCancelWaiting } from './waiting-queries'
import { endingOf, placeInLine } from './waiting-text'

type Props = {
  requestId: string
  onCalled: (callId: string) => void
  onCallAnother: () => void
}

export function WaitingCard({ requestId, onCalled, onCallAnother }: Props) {
  const request = useCallRequest(requestId)
  const callId = request.data?.call_id
  useEffect(() => {
    if (callId) onCalled(callId)
  }, [callId, onCalled])

  if (request.isPending || callId) return <Skeleton className="h-48 w-full" />
  if (!request.data) {
    return (
      <Alert
        tone="danger"
        title="The waiting call could not be loaded"
        action={<BackToForm onClick={onCallAnother} />}
      >
        <p>{errorMessage(request.error)}</p>
      </Alert>
    )
  }
  const ending = endingOf(request.data.status)
  if (ending) {
    return (
      <Alert
        tone={ending.tone}
        title={ending.title}
        action={<BackToForm onClick={onCallAnother} />}
      >
        <p>{ending.text}</p>
      </Alert>
    )
  }
  return <Waiting request={request.data} onCallAnother={onCallAnother} />
}

function BackToForm({ onClick }: { onClick: () => void }) {
  return (
    <Button onClick={onClick} size="sm">
      Back to the form
    </Button>
  )
}

function Waiting({ request, onCallAnother }: { request: CallRequest; onCallAnother: () => void }) {
  const cancel = useCancelWaiting()
  return (
    <section
      aria-labelledby="waiting-card-title"
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 id="waiting-card-title" className="text-base font-semibold break-words">
          Waiting to call {request.customer_name ?? 'your customer'}
        </h2>
        <p className="text-sm text-text-muted">Mobile {phoneEnding(request.phone_masked)}</p>
      </div>
      <output aria-label="Place in line" className="text-base font-medium">
        {placeInLine(request)}
      </output>
      <p className="text-sm text-text-muted">
        The call starts by itself when the line is free. You can leave this page.
      </p>
      {cancel.isError && <CancelError error={cancel.error} />}
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" size="lg" onClick={onCallAnother}>
          Call someone else too
        </Button>
        <Button
          size="lg"
          loading={cancel.isPending}
          onClick={() => cancel.mutate(request.request_id)}
        >
          Cancel this call
        </Button>
      </div>
    </section>
  )
}

export function CancelError({ error }: { error: unknown }) {
  return (
    <Alert tone="danger" title="The call was not cancelled">
      <p>{errorMessage(error)}</p>
    </Alert>
  )
}
