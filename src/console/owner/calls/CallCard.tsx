// The call the owner is following (Phase 3 F-4): its status, a running clock once it is
// answered, what is being said, and how it ended. Polls at the server's pace until the
// call has ended and its transcript is complete.
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { errorMessage, isApiError } from '../../api/errors'
import type { OwnerCall } from '../../api/types'
import { Alert, Button, buttonClasses, Skeleton } from '../../components/ui'
import { formatRupees } from '../../lib/billing'
import { formatClock, formatDuration, phoneEnding } from './call-format'
import { CallStatusBadge } from './CallStatusBadge'
import { useCall, useTranscript } from './call-queries'
import { SummaryView } from './SummaryView'
import { TranscriptView } from './TranscriptView'

type Props = { callId: string; onCallAnother: () => void }

export function CallCard({ callId, onCallAnother }: Props) {
  const call = useCall(callId)
  if (call.isPending) return <Skeleton className="h-48 w-full" />
  if (call.isError) {
    return (
      <Alert
        tone="danger"
        title={
          isApiError(call.error, 'NOT_FOUND')
            ? 'This call was not found'
            : 'The call could not be loaded'
        }
        action={
          <Button onClick={onCallAnother} size="sm">
            Back to the form
          </Button>
        }
      >
        <p>{errorMessage(call.error)}</p>
      </Alert>
    )
  }
  return <Card call={call.data} onCallAnother={onCallAnother} />
}

function Card({ call, onCallAnother }: { call: OwnerCall; onCallAnother: () => void }) {
  const ended = call.status === 'ended'
  const who = call.customer_name ?? 'your customer'
  return (
    <section
      aria-labelledby="call-card-title"
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="call-card-title" className="text-base font-semibold break-words">
            {ended ? `Call with ${who} ended` : `Calling ${who}`}
          </h2>
          <p className="text-sm text-text-muted">Mobile {phoneEnding(call.phone_masked)}</p>
        </div>
        <div className="flex items-center gap-3">
          {!ended && call.answered_at && <RunningClock since={call.answered_at} />}
          <output aria-label="Call status">
            <CallStatusBadge call={{ status: call.status, outcome: call.outcome }} />
          </output>
        </div>
      </div>
      {ended && call.duration_seconds !== null && (
        <p className="text-sm text-text-muted">
          Talked for {formatDuration(call.duration_seconds)}.
          {call.charge_paise !== null && ` Cost ${formatRupees(call.charge_paise)}.`}
        </p>
      )}
      {call.summary && (
        <div className="border-t border-border pt-4">
          <h3 className="mb-3 text-sm font-semibold">Summary</h3>
          <SummaryView summary={call.summary} />
        </div>
      )}
      <div className="border-t border-border pt-4">
        <h3 className="mb-3 text-sm font-semibold">What was said</h3>
        <CardTranscript call={call} />
      </div>
      {ended ? (
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" size="lg" onClick={onCallAnother}>
            Call someone else
          </Button>
          <Link to="/history" className={buttonClasses('secondary', 'lg')}>
            See all calls
          </Link>
        </div>
      ) : (
        <p className="text-sm text-text-muted">
          This page follows the call by itself. You can leave it and come back.
        </p>
      )}
    </section>
  )
}

function CardTranscript({ call }: { call: OwnerCall }) {
  const transcript = useTranscript(call.call_id)
  if (transcript.isPending) return <Skeleton className="h-16 w-full" />
  if (transcript.isError) {
    return (
      <p className="text-sm text-danger-fg">
        The transcript could not be loaded. {errorMessage(transcript.error)}
      </p>
    )
  }
  return (
    <TranscriptView
      transcript={transcript.data}
      customerName={call.customer_name}
      live={call.status !== 'ended'}
    />
  )
}

/** Time since the customer answered, ticking each second. */
function RunningClock({ since }: { since: string }) {
  const start = new Date(since).getTime()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  // aria-hidden: a ticking value read aloud every second is noise; the status says enough.
  return (
    <span aria-hidden="true" className="font-mono text-sm tabular-nums text-text-muted">
      {formatClock((now - start) / 1000)}
    </span>
  )
}
