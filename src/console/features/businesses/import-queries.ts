import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, idempotent, ifMatch } from '../../api/client.ts'
import { isApiError } from '../../api/errors.ts'
import type { Knowledge, KnowledgeImport, KnowledgeSummary } from '../../api/types.ts'
import { isFinished, POLL_MS } from './import-utils.ts'
import { knowledgeKeys } from './knowledge-queries.ts'
import { businessKeys } from './queries.ts'

export const importKeys = {
  latest: (businessId: string) => [...businessKeys.of(businessId), 'knowledge-import'] as const,
  job: (id: string) => ['knowledge-import', id] as const,
}

/** The business's newest import; null when it never had one (the API answers 404). */
export function useLatestImport(businessId: string) {
  return useQuery({
    queryKey: importKeys.latest(businessId),
    queryFn: async ({ signal }) => {
      try {
        return await api.get('/admin/businesses/{business_id}/knowledge/imports/latest', {
          path: { business_id: businessId },
          signal,
        })
      } catch (error) {
        if (isApiError(error) && error.code === 'NOT_FOUND') return null
        throw error
      }
    },
  })
}

/** One import, asked again every 1.5 s until it has finished. */
export function useImportJob(jobId: string | undefined) {
  return useQuery({
    queryKey: importKeys.job(jobId ?? ''),
    queryFn: ({ signal }) =>
      api.get('/admin/knowledge/imports/{job_id}', {
        path: { job_id: jobId ?? '' },
        signal,
      }),
    enabled: !!jobId,
    refetchInterval: (query) => {
      const job = query.state.data
      return job && isFinished(job) ? false : POLL_MS
    },
  })
}

export function useStartImport(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { url: string; model_id: string | undefined }) =>
      api.post(
        '/admin/businesses/{business_id}/knowledge/imports',
        { url: body.url, ...(body.model_id ? { model_id: body.model_id } : {}) },
        { path: { business_id: businessId }, headers: idempotent(crypto.randomUUID()) },
      ),
    onSuccess: (job) => {
      queryClient.setQueryData(importKeys.job(job.id), job)
      queryClient.setQueryData(importKeys.latest(businessId), job)
    },
  })
}

/** Refresh what an import changed: the versions list, readiness and the latest import. */
export function useImportFinished(businessId: string) {
  const queryClient = useQueryClient()
  return (job: KnowledgeImport) => {
    queryClient.setQueryData(importKeys.latest(businessId), job)
    void queryClient.invalidateQueries({ queryKey: knowledgeKeys.versions(businessId) })
    void queryClient.invalidateQueries({ queryKey: businessKeys.readiness(businessId) })
  }
}

/** Put a waiting website draft into the business's knowledge draft. `draft` is the draft
 * it replaces (its ETag guards against a change made meanwhile). */
export function useUseImportDraft(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ jobId, draft }: { jobId: string; draft: KnowledgeSummary | undefined }) =>
      api.post('/admin/knowledge/imports/{job_id}/use', undefined, {
        path: { job_id: jobId },
        ...(draft ? { headers: ifMatch(draft) } : {}),
      }),
    onSuccess: (version: Knowledge, { jobId }) => {
      queryClient.setQueryData(knowledgeKeys.version(version.id), version)
      void queryClient.invalidateQueries({ queryKey: importKeys.job(jobId) })
      void queryClient.invalidateQueries({ queryKey: importKeys.latest(businessId) })
      void queryClient.invalidateQueries({ queryKey: knowledgeKeys.versions(businessId) })
      void queryClient.invalidateQueries({ queryKey: businessKeys.readiness(businessId) })
    },
  })
}
