// The owner's calls waiting in the queue, polled at the pace the server asks for.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { isApiError } from '../../api/errors'
import type { CallRequest } from '../../api/types'

const waitingKeys = {
  list: ['owner', 'call-requests', 'waiting'] as const,
  one: (requestId: string) => ['owner', 'call-requests', 'one', requestId] as const,
}

export function useCallRequest(requestId: string) {
  return useQuery({
    queryKey: waitingKeys.one(requestId),
    queryFn: ({ signal }) =>
      api.get('/call-requests/{request_id}', { path: { request_id: requestId }, signal }),
    refetchInterval: (query) => query.state.data?.poll_after_ms ?? false,
  })
}

async function waitingCalls(signal: AbortSignal): Promise<CallRequest[]> {
  try {
    return (await api.get('/call-requests', { signal })).items
  } catch (error) {
    // A server from before the call queue: nothing can be waiting there.
    if (isApiError(error, 'NOT_FOUND')) return []
    throw error
  }
}

export function useWaitingCalls() {
  return useQuery({
    queryKey: waitingKeys.list,
    queryFn: ({ signal }) => waitingCalls(signal),
    // Always asked again on opening the form: a call may have joined or left meanwhile.
    staleTime: 0,
    refetchInterval: (query) => query.state.data?.[0]?.poll_after_ms ?? false,
  })
}

export function useCancelWaiting() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requestId: string) =>
      api.post('/call-requests/{request_id}/cancel', undefined, {
        path: { request_id: requestId },
      }),
    // Also after a refusal ("already starting"): what is on screen is out of date.
    onSettled: (_data, _error, requestId) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: waitingKeys.list }),
        queryClient.invalidateQueries({ queryKey: waitingKeys.one(requestId) }),
      ]),
  })
}
