// The calls waiting for a free line, listed under the form. Nothing waiting: no section.
import { errorMessage } from '../../api/errors'
import type { CallRequest } from '../../api/types'
import { Button } from '../../components/ui'
import { phoneEnding } from './call-format'
import { CancelError } from './WaitingCard'
import { useCancelWaiting, useWaitingCalls } from './waiting-queries'
import { placeInLine } from './waiting-text'

export function WaitingCalls() {
  const waiting = useWaitingCalls()
  const cancel = useCancelWaiting()
  if (!waiting.data) {
    if (!waiting.isError) return null
    return (
      <p className="text-sm text-danger-fg">
        Your waiting calls could not be loaded. {errorMessage(waiting.error)}
      </p>
    )
  }
  // A refused cancel usually means the call started and left the list: still say so.
  if (waiting.data.length === 0 && !cancel.isError) return null
  return (
    <section
      aria-labelledby="waiting-title"
      className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 sm:p-5"
    >
      <h2 id="waiting-title" className="text-md font-semibold">
        Waiting calls
      </h2>
      {cancel.isError && <CancelError error={cancel.error} />}
      <ul className="flex flex-col divide-y divide-border">
        {waiting.data.map((request) => (
          <WaitingRow
            key={request.request_id}
            request={request}
            cancelling={cancel.isPending && cancel.variables === request.request_id}
            onCancel={() => cancel.mutate(request.request_id)}
          />
        ))}
      </ul>
    </section>
  )
}

type RowProps = { request: CallRequest; cancelling: boolean; onCancel: () => void }

function WaitingRow({ request, cancelling, onCancel }: RowProps) {
  const who = request.customer_name ?? 'Customer'
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="font-medium break-words">{who}</span>
        <span className="text-sm text-text-muted">
          Mobile {phoneEnding(request.phone_masked)}. {placeInLine(request)}
        </span>
      </div>
      {request.status === 'waiting' && (
        <Button loading={cancelling} onClick={onCancel} aria-label={`Cancel the call to ${who}`}>
          Cancel
        </Button>
      )}
    </li>
  )
}
