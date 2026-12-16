import { requireVersion } from './version-utils.ts'
import { type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/index.ts'
import { can } from '../../lib/permissions.ts'
import { useCurrentUser } from '../session/current-user.ts'
import { useBusinessContext } from './business-context.ts'
import { pickVersion } from './version-utils.ts'
import { VersionList } from './Versions.tsx'
import { KnowledgeEditor } from './KnowledgeEditor.tsx'
import { knowledgeKeys, VERSIONS_SHOWN } from './knowledge-queries.ts'

function Frame({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-md font-semibold">Knowledge</h2>
        <p className="text-text-muted">
          What the agent knows about the business: products, prices, offers, hours. Write it as it
          should be spoken. Calls use the published version.
        </p>
      </div>
      {children}
    </div>
  )
}

export function KnowledgeSection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const [params] = useSearchParams()
  const options = useQuery({
    queryKey: knowledgeKeys.options,
    queryFn: ({ signal }) => api.get('/admin/knowledge-options', { signal }),
    staleTime: Infinity,
  })
  const versions = useQuery({
    queryKey: knowledgeKeys.versions(business.id),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}/knowledge', {
        path: { business_id: business.id },
        query: { limit: VERSIONS_SHOWN },
        signal,
      }),
  })
  const items = versions.data?.items ?? []
  const selected = pickVersion(items, params.get('version'))
  const full = useQuery({
    queryKey: knowledgeKeys.version(selected?.id ?? ''),
    queryFn: ({ signal }) =>
      api.get('/admin/knowledge/{version_id}', {
        path: { version_id: requireVersion(selected).id },
        signal,
      }),
    enabled: !!selected,
  })

  const failed = options.error ?? versions.error ?? full.error
  if (failed)
    return (
      <Frame>
        <ErrorState
          message={errorMessage(failed)}
          requestId={isApiError(failed) ? (failed.requestId ?? undefined) : undefined}
          onRetry={() => {
            void options.refetch()
            void versions.refetch()
            void full.refetch()
          }}
        />
      </Frame>
    )
  if (!options.data || !versions.data || (selected && !full.data))
    return (
      <Frame>
        <Skeleton className="h-96 w-full max-w-form" />
      </Frame>
    )

  if (!selected && !can(me, 'admin:business:write'))
    return (
      <Frame>
        <EmptyState title="No knowledge brief yet">
          Staff who can edit businesses write the first one here.
        </EmptyState>
      </Frame>
    )

  return (
    <Frame>
      {items.length > 0 && (
        <VersionList caption="Knowledge versions" versions={items} selectedId={selected?.id} />
      )}
      {!selected && (
        <p className="text-text-muted">
          No brief yet. Fill in the headings below and create the first draft.
        </p>
      )}
      <KnowledgeEditor
        key={selected?.id ?? 'new'}
        business={business}
        options={options.data}
        version={full.data}
        published={items.find((v) => v.status === 'published')}
        draft={items.find((v) => v.status === 'draft')}
      />
    </Frame>
  )
}
