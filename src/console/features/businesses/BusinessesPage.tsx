// Businesses: newest first, cursor pages (admin-console-ui patterns, list page).
// Status, search and the page cursor live in the URL; the cursors of earlier pages live
// in the history entry, so Back, "Newer" and a reload all work (same as the audit log).
import { useId, useState, type FormEvent } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { Search } from 'lucide-react'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { BusinessListItem } from '../../api/types'
import {
  Button,
  buttonClasses,
  EmptyState,
  ErrorState,
  Forbidden,
  Input,
  NoResults,
  PageHeader,
  Select,
  StatusBadge,
  Table,
  TableSkeletonRows,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from '../../components/ui'
import { formatDate } from '../../lib/format'
import { can } from '../../lib/permissions'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { useCurrentUser } from '../session/current-user'
import { BUSINESS_PAGE_SIZE, businessKeys } from './queries'
import { BUSINESS_STATUSES, isBusinessStatus, STATUS_LABELS, STATUS_TONES } from './status'

const COLUMNS = 5
const SEARCH_MAX = 200 // the API's name limit

type HistoryState = { newer?: Array<string | null> } | null

function BusinessRow({ business }: { business: BusinessListItem }) {
  return (
    <Tr>
      <Td>
        <Link
          to={`/businesses/${business.id}`}
          className="inline-flex min-h-7 items-center font-medium text-link hover:underline focus-visible:underline"
        >
          {business.display_name}
        </Link>
      </Td>
      <Td className="whitespace-nowrap">
        <code className="font-mono text-sm">{business.code}</code>
      </Td>
      <Td>
        <StatusBadge tone={STATUS_TONES[business.status]}>
          {STATUS_LABELS[business.status]}
        </StatusBadge>
      </Td>
      <Td>{business.owner_name ?? <span className="text-text-muted">Not set</span>}</Td>
      <Td className="whitespace-nowrap">
        <time dateTime={business.created_at}>{formatDate(business.created_at)}</time>
      </Td>
    </Tr>
  )
}

export function BusinessesPage() {
  const me = useCurrentUser()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const rawStatus = params.get('status')
  const status = isBusinessStatus(rawStatus) ? rawStatus : null
  const q = params.get('q')?.trim() || null
  const cursor = params.get('cursor')
  const newer = (location.state as HistoryState)?.newer ?? []
  const [searchText, setSearchText] = useState(q ?? '')
  const searchId = useId()

  const page = useQuery({
    queryKey: businessKeys.list(status, q, cursor),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses', {
        query: { status, q, cursor, limit: BUSINESS_PAGE_SIZE },
        signal,
      }),
    placeholderData: keepPreviousData,
  })
  const slow = useDelayedFlag(page.isPending)

  /** A new filter or search starts again from the newest. */
  function setFilters(next: { status?: string | null; q?: string | null }) {
    const search = new URLSearchParams()
    const s = next.status === undefined ? status : next.status
    const text = next.q === undefined ? q : next.q
    if (s) search.set('status', s)
    if (text) search.set('q', text)
    setParams(search)
  }

  function onSearch(event: FormEvent) {
    event.preventDefault()
    setFilters({ q: searchText.trim() || null })
  }

  function clearFilters() {
    setSearchText('')
    setParams({})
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

  if (isApiError(page.error, 'FORBIDDEN')) return <Forbidden what="businesses" />
  if (isApiError(page.error, 'UNAUTHENTICATED')) return null

  const canCreate = can(me, 'admin:business:write')
  const newBusiness = canCreate && (
    <Link to="/businesses/new" className={buttonClasses('primary')}>
      New business
    </Link>
  )
  const items = page.data?.items ?? []
  const filtered = status !== null || q !== null
  const firstPage = cursor === null

  return (
    <>
      <PageHeader
        title="Businesses"
        description="Every business on the platform, newest first."
        actions={newBusiness}
      />
      <div className="flex flex-wrap items-end gap-3">
        <search>
          <form onSubmit={onSearch} className="flex items-end gap-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={searchId} className="text-sm font-medium">
                Search
              </label>
              <Input
                id={searchId}
                type="search"
                value={searchText}
                maxLength={SEARCH_MAX}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Name or BIZ- code"
                className="w-64"
              />
            </div>
            <Button type="submit" icon={<Search aria-hidden="true" className="size-4" />}>
              Search
            </Button>
          </form>
        </search>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Status</span>
          <Select
            value={status ?? ''}
            onChange={(e) => setFilters({ status: e.target.value || null })}
            className="w-48"
          >
            <option value="">All statuses</option>
            {BUSINESS_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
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
        filtered ? (
          <NoResults what="businesses" onClear={clearFilters} />
        ) : firstPage ? (
          <EmptyState title="No businesses yet" action={newBusiness || undefined}>
            Each business you onboard appears here, with its status and owner.
          </EmptyState>
        ) : (
          <EmptyState title="No older businesses">You have reached the oldest one.</EmptyState>
        )
      ) : (
        <Table caption="Businesses" busy={page.isFetching}>
          <THead>
            <Tr>
              <Th>Name</Th>
              <Th>Code</Th>
              <Th>Status</Th>
              <Th>Owner</Th>
              <Th>Created</Th>
            </Tr>
          </THead>
          <TBody>
            {page.isPending
              ? slow && <TableSkeletonRows columns={COLUMNS} rows={8} />
              : items.map((b) => <BusinessRow key={b.id} business={b} />)}
          </TBody>
        </Table>
      )}

      <nav aria-label="Business pages" className="flex items-center justify-between gap-3">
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
