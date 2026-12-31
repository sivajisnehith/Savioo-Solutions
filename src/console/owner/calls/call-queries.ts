// The owner's calls in the query cache. Live calls are polled at the pace the server asks
// for (poll_after_ms); finished ones stop polling (the server sends null).
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { OwnerCall } from '../../api/types'

export const callKeys = {
  all: ['owner', 'calls'] as const,
  active: ['owner', 'calls', 'active'] as const,
  history: (needsTeam: boolean) => ['owner', 'calls', 'history', { needsTeam }] as const,
  recent: ['owner', 'calls', 'recent'] as const,
  one: (callId: string) => ['owner', 'calls', 'one', callId] as const,
  transcript: (callId: string) => ['owner', 'calls', 'one', callId, 'transcript'] as const,
}

const LIVE_REFRESH_MS = 5_000

/** How often to read a list again: only while a call in it is live or its summary is being
 * written, so its row turns into how it went. */
export function whileLive(calls: readonly OwnerCall[] = []): number | false {
  return calls.some((call) => call.poll_after_ms !== null) ? LIVE_REFRESH_MS : false
}

export function useCall(callId: string) {
  return useQuery({
    queryKey: callKeys.one(callId),
    queryFn: ({ signal }) => api.get('/calls/{call_id}', { path: { call_id: callId }, signal }),
    refetchInterval: (query) => query.state.data?.poll_after_ms ?? false,
  })
}

/** The whole transcript each time: a call has at most a few dozen lines, and asking for
 * everything keeps the order right even if a poll is missed. */
export function useTranscript(callId: string) {
  return useQuery({
    queryKey: callKeys.transcript(callId),
    queryFn: ({ signal }) =>
      api.get('/calls/{call_id}/transcript', { path: { call_id: callId }, signal }),
    refetchInterval: (query) => query.state.data?.poll_after_ms ?? false,
  })
}
