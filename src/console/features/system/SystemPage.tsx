// System: switches that act on every business at once. Each loads on its own, so one that
// fails leaves the other usable.
import type { ReactNode } from 'react'
import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import { ErrorState, PageHeader, Skeleton } from '../../components/ui'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { callingKey, callQueueKey, testHoursKey } from './calling-switch'
import { CallingSwitch } from './CallingSwitch'
import { CallQueueSwitch } from './CallQueueSwitch'
import { TestHoursCard } from './TestHoursCard'

const LIVE_REFRESH_MS = 10_000 // the counts of live and waiting calls move on their own

export function SystemPage() {
  const calling = useQuery({
    queryKey: callingKey,
    queryFn: ({ signal }) => api.get('/admin/system/calling', { signal }),
    refetchInterval: LIVE_REFRESH_MS,
  })
  const queue = useQuery({
    queryKey: callQueueKey,
    queryFn: ({ signal }) => api.get('/admin/system/call-queue', { signal }),
    refetchInterval: LIVE_REFRESH_MS,
  })
  const testHours = useQuery({
    queryKey: testHoursKey,
    queryFn: ({ signal }) => api.get('/admin/system/test-hours', { signal }),
  })
  return (
    <>
      <PageHeader title="System" description="Switches that act on every business at once." />
      <div className="flex flex-col gap-6">
        <Loaded query={calling}>{(state) => <CallingSwitch state={state} />}</Loaded>
        {/* A server from before one of these answers "not found": then it is not shown. */}
        {!isApiError(queue.error, 'NOT_FOUND') && (
          <Loaded query={queue}>{(state) => <CallQueueSwitch state={state} />}</Loaded>
        )}
        {!isApiError(testHours.error, 'NOT_FOUND') && (
          <Loaded query={testHours}>{(hours) => <TestHoursCard hours={hours} />}</Loaded>
        )}
      </div>
    </>
  )
}

type LoadedProps<T> = { query: UseQueryResult<T>; children: (data: T) => ReactNode }

function Loaded<T>({ query, children }: LoadedProps<T>) {
  const slow = useDelayedFlag(query.isPending)
  if (query.isPending) return slow && <Skeleton className="h-40 w-full max-w-form" />
  if (query.isError) {
    return (
      <ErrorState
        message={errorMessage(query.error)}
        requestId={isApiError(query.error) ? (query.error.requestId ?? undefined) : undefined}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    )
  }
  return children(query.data)
}
