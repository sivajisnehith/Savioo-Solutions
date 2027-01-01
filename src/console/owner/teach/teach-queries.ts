// What the agent knows and what it is being taught, in the query cache.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, idempotent } from '../../api/client'
import { isApiError } from '../../api/errors'
import type { Known, TaughtFact } from '../../api/types'

const teachKeys = {
  known: ['owner', 'teach', 'known'] as const,
  teachings: ['owner', 'teach', 'teachings'] as const,
}

/** A photo on a slow phone line. */
const UPLOAD_TIMEOUT_MS = 90_000

export type Lesson =
  | { readonly source: 'text'; readonly text: string }
  | { readonly source: 'webpage'; readonly url: string }
  | { readonly source: 'photo'; readonly image: string }
  | { readonly source: 'voice'; readonly audio: string }

async function known(signal: AbortSignal): Promise<Known | null> {
  try {
    return await api.get('/knowledge', { signal })
  } catch (error) {
    // A server from before teaching.
    if (isApiError(error, 'NOT_FOUND')) return null
    throw error
  }
}

/** Null when this server cannot teach yet. */
export function useKnown() {
  return useQuery({ queryKey: teachKeys.known, queryFn: ({ signal }) => known(signal) })
}

export function useTeachings() {
  return useQuery({
    queryKey: teachKeys.teachings,
    queryFn: ({ signal }) => api.get('/knowledge/teachings', { signal }),
    staleTime: 0,
    refetchInterval: (query) =>
      query.state.data?.items.find((t) => t.poll_after_ms !== null)?.poll_after_ms ?? false,
  })
}

function useRefresh() {
  const queryClient = useQueryClient()
  return (...keys: (keyof typeof teachKeys)[]) =>
    Promise.all(keys.map((key) => queryClient.invalidateQueries({ queryKey: teachKeys[key] })))
}

export function useTeach() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ lesson, key }: { lesson: Lesson; key: string }) =>
      api.post('/knowledge/teachings', lesson, {
        headers: idempotent(key),
        timeoutMs: UPLOAD_TIMEOUT_MS,
      }),
    onSuccess: () => refresh('teachings'),
  })
}

export function useApprove(teachingId: string) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (facts: TaughtFact[]) =>
      api.post(
        '/knowledge/teachings/{teaching_id}/approve',
        { facts },
        { path: { teaching_id: teachingId } },
      ),
    onSuccess: () => refresh('known', 'teachings'),
  })
}

export function useDiscard(teachingId: string) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: () =>
      api.post('/knowledge/teachings/{teaching_id}/discard', undefined, {
        path: { teaching_id: teachingId },
      }),
    onSuccess: () => refresh('teachings'),
  })
}

export function useForget() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (line: string) => api.post('/knowledge/forget', { line }),
    // Also after a refusal: what is on screen is out of date.
    onSettled: () => refresh('known'),
  })
}
