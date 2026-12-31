// Calling a customer (Phase 3 F-3), then following the call on a card until it ends (F-4).
// A call going on when the page opens (also after a refresh) is shown first. When the line
// is busy the call waits in the queue: WaitingCard, then the call's card.
import { useCallback, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { CallStarted } from '../../api/types'
import { ErrorState, Skeleton } from '../../components/ui'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { Panel } from '../Panel'
import { CallCard } from './CallCard'
import { asLiveCall } from './call-format'
import { callKeys } from './call-queries'
import { StartCallForm } from './StartCallForm'
import { WaitingCalls } from './WaitingCalls'
import { WaitingCard } from './WaitingCard'

export function CallArea({ businessName }: { businessName: string }) {
  const queryClient = useQueryClient()
  // The call this page follows: the business's live call when the page opens (also after
  // a refresh), or the one just started here. null: the owner chose to call someone else.
  const [following, setFollowing] = useState<string | null | undefined>(undefined)
  // The waiting call this page follows, before it has a call id.
  const [waitingFor, setWaitingFor] = useState<string | null>(null)
  const active = useQuery({
    queryKey: callKeys.active,
    queryFn: ({ signal }) => api.get('/calls/active', { signal }),
    enabled: following === undefined,
  })
  const slow = useDelayedFlag(active.isPending && following === undefined)

  const followStarted = (started: CallStarted) => {
    if (started.call_id) {
      const call = asLiveCall(started, started.call_id)
      queryClient.setQueryData(callKeys.one(call.call_id), call)
      setFollowing(call.call_id)
      void queryClient.invalidateQueries({ queryKey: callKeys.recent })
    } else if (started.request) {
      setWaitingFor(started.request.request_id)
    }
  }
  const followCalled = useCallback(
    (callId: string) => {
      setWaitingFor(null)
      setFollowing(callId)
      void queryClient.invalidateQueries({ queryKey: callKeys.recent })
    },
    [queryClient],
  )
  const callAnother = () => {
    setWaitingFor(null)
    setFollowing(null)
    void queryClient.invalidateQueries({ queryKey: callKeys.all })
  }

  if (waitingFor) {
    return (
      <WaitingCard
        key={waitingFor}
        requestId={waitingFor}
        onCalled={followCalled}
        onCallAnother={callAnother}
      />
    )
  }
  if (following === undefined) {
    if (active.isPending) return slow ? <Skeleton className="h-64 w-full" /> : null
    if (active.isError) {
      return (
        <ErrorState
          message={errorMessage(active.error)}
          requestId={isApiError(active.error) ? (active.error.requestId ?? undefined) : undefined}
          onRetry={() => void active.refetch()}
          retrying={active.isFetching}
        />
      )
    }
  }
  const callId = following === undefined ? (active.data?.call?.call_id ?? null) : following
  if (callId) return <CallCard key={callId} callId={callId} onCallAnother={callAnother} />
  return (
    <>
      <Panel title="Call a customer" note="Your agent calls them and tells you how it went.">
        <StartCallForm
          businessName={businessName}
          onStarted={followStarted}
          onAlreadyActive={(id) => setFollowing(id)}
          onAlreadyWaiting={setWaitingFor}
        />
      </Panel>
      <WaitingCalls />
    </>
  )
}
