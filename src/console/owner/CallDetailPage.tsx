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
import { SummaryView } from './calls/SummaryView'
import { TranscriptView } from './calls/TranscriptView'
import { Details } from './AccountSection'
import { OWNER_LINK } from './owner-text'
import { Panel } from './Panel'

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
    [
      'How it went',
      <CallStatusBadge key="outcome" call={{ status: call.status, outcome: call.outcome }} />,
    ],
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
      {/* The facts and the summary stand beside what was said; on a phone they come first. */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-1">
          <Panel title="About this call">
            <Details rows={rows} />
          </Panel>
          {call.summary && (
            <Panel title="Summary">
              <SummaryView summary={call.summary} />
            </Panel>
          )}
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <Panel title="What was said">
            <Transcript call={call} />
          </Panel>
        </div>
      </div>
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
