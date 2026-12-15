// History: the business's calls, newest first (Phase 3 F-5). Each opens its own page with
// the transcript. A live call in the list keeps the list fresh until it ends.
import { useInfiniteQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { api } from '../api/client'
import { errorMessage, isApiError } from '../api/errors'
import type { OwnerCall } from '../api/types'
import {
  Button,
  buttonClasses,
  EmptyState,
  ErrorState,
  OWNER_APP_NAME,
  PageHeader,
  Skeleton,
} from '../components/ui'
import { useCurrentUser } from '../features/session/current-user'
import { useDelayedFlag } from '../lib/useDelayedFlag'
import { formatRupees } from '../lib/billing'
import { formatCallTime, formatClock, phoneEnding } from './calls/call-format'
import { callKeys } from './calls/call-queries'
import { CallStatusBadge } from './calls/CallStatusBadge'
import { NoBusiness } from './NoBusiness'
import { activeBusiness } from './owner-session'

const PAGE_SIZE = 20
const LIVE_REFRESH_MS = 5_000

export function HistoryPage() {
  const me = useCurrentUser()
  return (
    <>
      <PageHeader
        title="Call history"
        description="Every call your agent made, newest first. Times are in IST."
        app={OWNER_APP_NAME}
      />
      {activeBusiness(me) ? <CallList /> : <NoBusiness />}
    </>
  )
}

function CallList() {
  const calls = useInfiniteQuery({
    queryKey: callKeys.history,
    queryFn: ({ pageParam, signal }) =>
      api.get('/calls', { query: { cursor: pageParam, limit: PAGE_SIZE }, signal }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
    // Only while a call in the list is live, so its row turns into how it went.
    refetchInterval: (query) =>
      query.state.data?.pages.some((p) => p.items.some((c) => c.status !== 'ended'))
        ? LIVE_REFRESH_MS
        : false,
  })
  const slow = useDelayedFlag(calls.isPending)
  const items = calls.data?.pages.flatMap((p) => p.items) ?? []

  if (calls.isPending) {
    return slow ? (
      <div className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    ) : null
  }
  if (calls.isError && items.length === 0) {
    return (
      <ErrorState
        message={errorMessage(calls.error)}
        requestId={isApiError(calls.error) ? (calls.error.requestId ?? undefined) : undefined}
        onRetry={() => void calls.refetch()}
        retrying={calls.isFetching}
      />
    )
  }
  if (items.length === 0) {
    return (
      <EmptyState
        title="No calls yet."
        action={
          <Link to="/" className={buttonClasses('primary', 'md')}>
            Call a customer
          </Link>
        }
      >
        Calls your agent makes are listed here, with what was said.
      </EmptyState>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <ul
        aria-label="Calls"
        className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface"
      >
        {items.map((call) => (
          <li key={call.call_id}>
            <CallRow call={call} />
          </li>
        ))}
      </ul>
      {calls.isFetchNextPageError && (
        <p className="text-sm text-danger-fg">{errorMessage(calls.error)}</p>
      )}
      {calls.hasNextPage && (
        <Button
          className="self-start"
          loading={calls.isFetchingNextPage}
          onClick={() => void calls.fetchNextPage()}
        >
          Show older calls
        </Button>
      )}
    </div>
  )
}

function CallRow({ call }: { call: OwnerCall }) {
  return (
    <Link
      to={`/history/${encodeURIComponent(call.call_id)}`}
      className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-subtle"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="truncate font-medium">{call.customer_name ?? 'No name given'}</span>
          <CallStatusBadge call={call} />
        </div>
        <span className="text-sm text-text-muted">
          <time dateTime={call.created_at}>{formatCallTime(call.created_at)}</time>
          {' · '}
          {phoneEnding(call.phone_masked)}
          {call.duration_seconds !== null && (
            <>
              {' · '}
              <span className="tabular-nums">{formatClock(call.duration_seconds)}</span>
            </>
          )}
          {call.charge_paise !== null && (
            <>
              {' · '}
              <span className="tabular-nums">{formatRupees(call.charge_paise)}</span>
            </>
          )}
        </span>
      </div>
      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-text-faint" />
    </Link>
  )
}
