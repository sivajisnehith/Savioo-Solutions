import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client.ts'
import { agentKeys } from './agent-queries.ts'
import { useLatestImport } from './import-queries.ts'
import { knowledgeKeys, VERSIONS_SHOWN } from './knowledge-queries.ts'
import { pickVersion, requireVersion } from './version-utils.ts'

/** Everything the Knowledge tab reads: options, versions, the selected one, the models
 * an import may draft with and the business's latest import. */
export function useKnowledgeData(businessId: string, versionParam: string | null) {
  const options = useQuery({
    queryKey: knowledgeKeys.options,
    queryFn: ({ signal }) => api.get('/admin/knowledge-options', { signal }),
    staleTime: Infinity,
  })
  const agentOptions = useQuery({
    queryKey: agentKeys.options,
    queryFn: ({ signal }) => api.get('/admin/agent-options', { signal }),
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
  const queries = [options, agentOptions, versions, latest, full]
  return {
    options,
    agentOptions,
    latest,
    items,
    selected,
    full,
    error: queries.map((q) => q.error).find((e) => e !== null) ?? null,
    ready:
      !!options.data &&
      !!agentOptions.data &&
      !!versions.data &&
      !latest.isPending &&
      (!selected || !!full.data),
    refetch: () => queries.forEach((q) => void q.refetch()),
  }
}
