// Everything staff did to this business, newest first (the audit log, filtered).
import { useInfiniteQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import { Button, EmptyState, ErrorState, Forbidden } from '../../components/ui'
import { can } from '../../lib/permissions'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { AuditTable } from '../audit/AuditTable'
import { AUDIT_PAGE_SIZE } from '../audit/queries'
import { useCurrentUser } from '../session/current-user'
import { useBusinessContext } from './business-context'
import { businessKeys } from './queries'

export function AuditSection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const allowed = can(me, 'admin:audit:read')
  const entries = useInfiniteQuery({
    queryKey: [...businessKeys.of(business.id), 'audit'],
    queryFn: ({ pageParam, signal }) =>
      api.get('/admin/audit', {
        query: { business_id: business.id, cursor: pageParam, limit: AUDIT_PAGE_SIZE },
        signal,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
    enabled: allowed,
  })
  const slow = useDelayedFlag(entries.isPending)

  if (!allowed || isApiError(entries.error, 'FORBIDDEN')) return <Forbidden what="the audit log" />
  const items = entries.data?.pages.flatMap((p) => p.items) ?? []

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-md font-semibold">Audit</h2>
        <p className="text-text-muted">Changes to this business, newest first. Times are in IST.</p>
      </div>
      {entries.isError && items.length === 0 ? (
        <ErrorState
          message={errorMessage(entries.error)}
          requestId={isApiError(entries.error) ? (entries.error.requestId ?? undefined) : undefined}
          onRetry={() => void entries.refetch()}
          retrying={entries.isFetching}
        />
      ) : !entries.isPending && items.length === 0 ? (
        <EmptyState title="Nothing recorded yet">
          Changes appear here as staff make them.
        </EmptyState>
      ) : (
        <AuditTable
          caption={`Audit entries for ${business.display_name}`}
          entries={items}
          busy={entries.isFetching}
          loading={entries.isPending && slow}
        />
      )}
      {entries.hasNextPage && (
        <div>
          <Button onClick={() => void entries.fetchNextPage()} loading={entries.isFetchingNextPage}>
            Show older entries
          </Button>
        </div>
      )}
    </div>
  )
}
