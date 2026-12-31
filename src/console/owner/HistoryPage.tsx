// Calls: the business's calls, newest first (Phase 3 F-5). Each opens its own page with
// the transcript. A live call in the list keeps the list fresh until it ends.
import { useInfiniteQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../api/client'
import { errorMessage, isApiError } from '../api/errors'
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
import { callKeys, whileLive } from './calls/call-queries'
import { CallTable } from './calls/CallTable'
import { NoBusiness } from './NoBusiness'
import { activeBusiness } from './owner-session'

const PAGE_SIZE = 20

export function HistoryPage() {
  const me = useCurrentUser()
  return (
    <>
      <PageHeader
        title="Calls"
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
    refetchInterval: (query) => whileLive(query.state.data?.pages.flatMap((p) => p.items)),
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
      <CallTable calls={items} />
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
