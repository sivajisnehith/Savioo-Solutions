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
import { AgentEditor } from './AgentEditor.tsx'
import { agentKeys, VERSIONS_SHOWN } from './agent-queries.ts'

function Frame({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-md font-semibold">Agent</h2>
        <p className="text-text-muted">
          Calls use the published version. Change a draft, then publish it.
        </p>
      </div>
      {children}
    </div>
  )
}

export function AgentSection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const [params] = useSearchParams()
  const options = useQuery({
    queryKey: agentKeys.options,
    queryFn: ({ signal }) => api.get('/admin/agent-options', { signal }),
    staleTime: Infinity, // server configuration: changes only with a release
  })
  const versions = useQuery({
    queryKey: agentKeys.versions(business.id),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}/agent-profiles', {
        path: { business_id: business.id },
        query: { limit: VERSIONS_SHOWN },
        signal,
      }),
  })

  const failed = options.error ?? versions.error
  if (failed)
    return (
      <Frame>
        <ErrorState
          message={errorMessage(failed)}
          requestId={isApiError(failed) ? (failed.requestId ?? undefined) : undefined}
          onRetry={() => {
            void options.refetch()
            void versions.refetch()
          }}
        />
      </Frame>
    )
  if (!options.data || !versions.data)
    return (
      <Frame>
        <Skeleton className="h-64 w-full max-w-form" />
      </Frame>
    )

  const items = versions.data.items
  const selected = pickVersion(items, params.get('version'))
  const published = items.find((v) => v.status === 'published')
  const draft = items.find((v) => v.status === 'draft')

  if (!selected && !can(me, 'admin:business:write'))
    return (
      <Frame>
        <EmptyState title="No agent profile yet">
          Staff who can edit businesses create the first one here.
        </EmptyState>
      </Frame>
    )

  return (
    <Frame>
      {items.length > 0 && (
        <VersionList caption="Agent profile versions" versions={items} selectedId={selected?.id} />
      )}
      {!selected && (
        <p className="text-text-muted">
          No agent profile yet. Fill this in to create the first draft; it is used on calls once
          published.
        </p>
      )}
      <AgentEditor
        key={selected?.id ?? 'new'}
        business={business}
        options={options.data}
        profile={selected}
        published={published}
        hasDraft={draft}
      />
    </Frame>
  )
}
