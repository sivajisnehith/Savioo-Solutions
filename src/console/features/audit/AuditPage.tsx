// Audit log: read only, newest first, cursor pages (admin-console-ui patterns §11).
// The action filter and the page cursor live in the URL; the cursors of earlier pages
// live in the history entry, so Back and "Newer" both work, and so does a reload.
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import {
  Button,
  EmptyState,
  ErrorState,
  Forbidden,
  NoResults,
  PageHeader,
  Select,
} from '../../components/ui'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { AUDIT_PAGE_SIZE, auditKeys } from './queries'
import { AuditTable } from './AuditTable'
import { ACTION_LABELS, AUDIT_ACTIONS, isAuditAction } from './labels'

type HistoryState = { newer?: Array<string | null> } | null

export function AuditPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const rawAction = params.get('action')
  const action = isAuditAction(rawAction) ? rawAction : null
  const cursor = params.get('cursor')
  const newer = (location.state as HistoryState)?.newer ?? []

  const page = useQuery({
    queryKey: auditKeys.list(action, cursor),
    queryFn: ({ signal }) =>
      api.get('/admin/audit', { query: { action, cursor, limit: AUDIT_PAGE_SIZE }, signal }),
    placeholderData: keepPreviousData,
  })
  const slow = useDelayedFlag(page.isPending)

  function setAction(value: string) {
    // A new filter starts from the newest entries.
    setParams(value ? { action: value } : {}, { replace: false })
  }

  function goOlder(nextCursor: string) {
    const search = new URLSearchParams(params)
    search.set('cursor', nextCursor)
    void navigate({ search: search.toString() }, { state: { newer: [...newer, cursor] } })
  }

  function goNewer() {
    const search = new URLSearchParams(params)
    const previous = newer.at(-1) ?? null
    if (previous) search.set('cursor', previous)
    else search.delete('cursor')
    void navigate({ search: search.toString() }, { state: { newer: newer.slice(0, -1) } })
  }

  if (isApiError(page.error, 'FORBIDDEN')) return <Forbidden what="the audit log" />
  // The session ended: the app is already on its way to the login page.
  if (isApiError(page.error, 'UNAUTHENTICATED')) return null

  const items = page.data?.items ?? []
  const firstPage = cursor === null

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Logins, account changes and other staff actions, newest first. Times are in IST."
      />
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Action</span>
          <Select value={action ?? ''} onChange={(e) => setAction(e.target.value)} className="w-64">
            <option value="">All actions</option>
            {AUDIT_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {ACTION_LABELS[a]}
              </option>
            ))}
          </Select>
        </label>
        {page.isFetching && !page.isPending && (
          <output className="pb-2 text-sm text-text-muted">Updating…</output>
        )}
      </div>

      {page.isError ? (
        <ErrorState
          message={errorMessage(page.error)}
          requestId={isApiError(page.error) ? (page.error.requestId ?? undefined) : undefined}
          onRetry={() => void page.refetch()}
          retrying={page.isFetching}
        />
      ) : !page.isPending && items.length === 0 ? (
        action ? (
          <NoResults what="entries" onClear={() => setAction('')} />
        ) : firstPage ? (
          <EmptyState title="No audit entries yet">
            Logins and account changes appear here as they happen.
          </EmptyState>
        ) : (
          <EmptyState title="No older entries">You have reached the oldest entry.</EmptyState>
        )
      ) : (
        <AuditTable
          caption="Audit log entries"
          entries={items}
          busy={page.isFetching}
          loading={page.isPending && slow}
        />
      )}

      <nav aria-label="Audit log pages" className="flex items-center justify-between gap-3">
        <Button disabled={firstPage || page.isFetching} onClick={goNewer}>
          Newer
        </Button>
        <Button
          disabled={!page.data?.next_cursor || page.isFetching}
          onClick={() => page.data?.next_cursor && goOlder(page.data.next_cursor)}
        >
          Older
        </Button>
      </nav>
    </>
  )
}
