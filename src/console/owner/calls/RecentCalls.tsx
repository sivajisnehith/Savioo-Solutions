import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import { ErrorState, Skeleton } from '../../components/ui'
import { OWNER_LINK } from '../owner-text'
import { callKeys, whileLive } from './call-queries'
import { CallTable } from './CallTable'

const RECENT = 5

export function RecentCalls() {
  const calls = useQuery({
    queryKey: callKeys.recent,
    queryFn: ({ signal }) => api.get('/calls', { query: { limit: RECENT }, signal }),
    refetchInterval: (query) => whileLive(query.state.data?.items),
  })
  return (
    <section aria-labelledby="recent-title" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="recent-title" className="text-md font-semibold">
          Recent calls
        </h2>
        <Link to="/history" className={OWNER_LINK}>
          See all calls
        </Link>
      </div>
      {calls.data ? (
        calls.data.items.length > 0 ? (
          <CallTable calls={calls.data.items} />
        ) : (
          <p className="rounded-lg border border-border bg-surface p-5 text-text-muted">
            No calls yet. Calls your agent makes are listed here, with what was said.
          </p>
        )
      ) : calls.isError ? (
        <ErrorState
          title="Recent calls could not be loaded"
          message={errorMessage(calls.error)}
          requestId={isApiError(calls.error) ? (calls.error.requestId ?? undefined) : undefined}
          onRetry={() => void calls.refetch()}
          retrying={calls.isFetching}
        />
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </section>
  )
}
