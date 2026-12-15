// One call: when, to whom, how it went and what was said (Phase 3 F-5). A call of another
// business is "not found", exactly like one that does not exist: the API decides.
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { errorMessage, isApiError } from '../api/errors'
import type { OwnerCall } from '../api/types'
import {
  ErrorState,
  NotFound,
  OWNER_APP_NAME,
  PageHeader,
  Skeleton,
  useDocumentTitle,
} from '../components/ui'
import { useDelayedFlag } from '../lib/useDelayedFlag'
import { formatDateTime } from '../lib/format'
import { callCost, formatDuration, phoneEnding, SOURCE_LABEL } from './calls/call-format'
import { useCall, useTranscript } from './calls/call-queries'
import { CallStatusBadge } from './calls/CallStatusBadge'
import { TranscriptView } from './calls/TranscriptView'
import { OWNER_LINK } from './owner-text'

function BackLink() {
  return (
    <Link to="/history" className={OWNER_LINK}>
      <ChevronLeft aria-hidden="true" className="size-4" />
      All calls
    </Link>
  )
}

export function CallDetailPage() {
  const { callId = '' } = useParams()
  const call = useCall(callId)
  const slow = useDelayedFlag(call.isPending)

  if (call.isPending) {
    return slow ? <Skeleton className="h-64 w-full" /> : null
  }
  if (call.isError) {
    return (
      <>
        <BackLink />
        {isApiError(call.error, 'NOT_FOUND') ? (
          <MissingCall />
        ) : (
          <ErrorState
            message={errorMessage(call.error)}
            requestId={isApiError(call.error) ? (call.error.requestId ?? undefined) : undefined}
            onRetry={() => void call.refetch()}
            retrying={call.isFetching}
          />
        )}
      </>
    )
  }
  return <CallDetail call={call.data} />
}

function MissingCall() {
  useDocumentTitle('Call not found', OWNER_APP_NAME)
  return <NotFound what="call" />
}

function CallDetail({ call }: { call: OwnerCall }) {
  const who = call.customer_name ?? 'No name given'
  const rows: [string, ReactNode][] = [
    [
      'When',
      <time key="when" dateTime={call.created_at}>
        {formatDateTime(call.created_at)}
      </time>,
    ],
    ['Mobile', phoneEnding(call.phone_masked)],
    ['How it went', <CallStatusBadge key="outcome" call={call} />],
    [
      'Length',
      call.duration_seconds !== null
        ? formatDuration(call.duration_seconds)
        : call.status === 'ended'
          ? 'Not answered'
          : 'Still going on',
    ],
    ['Started', SOURCE_LABEL[call.source]],
  ]
  const cost = callCost(call)
  if (cost) rows.splice(4, 0, ['Cost', cost])
  return (
    <>
      <BackLink />
      <PageHeader title={`Call with ${who}`} app={OWNER_APP_NAME} />
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
        {rows.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-sm text-text-muted">{term}</dt>
            <dd className="-mt-2 min-w-0 sm:mt-0">{value}</dd>
          </div>
        ))}
      </dl>
      <section
        aria-labelledby="transcript-title"
        className="flex flex-col gap-3 border-t border-border pt-6"
      >
        <h2 id="transcript-title" className="text-base font-semibold">
          What was said
        </h2>
        <Transcript call={call} />
      </section>
    </>
  )
}

function Transcript({ call }: { call: OwnerCall }) {
  const transcript = useTranscript(call.call_id)
  if (transcript.isPending) return <Skeleton className="h-24 w-full" />
  if (transcript.isError) {
    return (
      <ErrorState
        title="The transcript could not be loaded"
        message={errorMessage(transcript.error)}
        onRetry={() => void transcript.refetch()}
        retrying={transcript.isFetching}
      />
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
