import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client.ts'
import { useLatestImport } from './import-queries.ts'
import { knowledgeKeys, VERSIONS_SHOWN } from './knowledge-queries.ts'
import { pickVersion, requireVersion } from './version-utils.ts'

/** Everything the Knowledge tab reads: options, versions, the selected one and the
 * business's latest import. */
export function useKnowledgeData(businessId: string, versionParam: string | null) {
  const options = useQuery({
    queryKey: knowledgeKeys.options,
    queryFn: ({ signal }) => api.get('/admin/knowledge-options', { signal }),
    staleTime: Infinity,
  })
  const versions = useQuery({
    queryKey: knowledgeKeys.versions(businessId),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}/knowledge', {
        path: { business_id: businessId },
        query: { limit: VERSIONS_SHOWN },
        signal,
      }),
  })
  const latest = useLatestImport(businessId)
  const items = versions.data?.items ?? []
  const selected = pickVersion(items, versionParam)
  const full = useQuery({
    queryKey: knowledgeKeys.version(selected?.id ?? ''),
    queryFn: ({ signal }) =>
      api.get('/admin/knowledge/{version_id}', {
        path: { version_id: requireVersion(selected).id },
        signal,
      }),
    enabled: !!selected,
  })
  const queries = [options, versions, latest, full]
  return {
    options,
    latest,
    items,
    selected,
    full,
    error: queries.map((q) => q.error).find((e) => e !== null) ?? null,
    ready: !!options.data && !!versions.data && !latest.isPending && (!selected || !!full.data),
    refetch: () => queries.forEach((q) => void q.refetch()),
  }
}
