import { type ReactNode } from 'react'
import { errorMessage, isApiError } from '../api/errors.ts'
import { Button, ErrorState, Skeleton } from '../components/ui/index.ts'
import type { Pages } from './useUsagePages.ts'

export function PagedList<T>({
  title,
  query,
  empty,
  more,
  children,
}: {
  readonly title: string
  readonly query: Pages<T>
  readonly empty: string
  readonly more: string
  /** One <li> per loaded item. */
  readonly children: (items: T[]) => ReactNode
}) {
  const items = query.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <div className="flex flex-col gap-3">
      <h3 className="font-semibold">{title}</h3>
      {query.isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : query.isError && items.length === 0 ? (
        <ErrorState
          message={errorMessage(query.error)}
          requestId={isApiError(query.error) ? (query.error.requestId ?? undefined) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : items.length === 0 ? (
        <p className="text-text-muted">{empty}</p>
      ) : (
        <>
          <ul
            aria-label={title}
            className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface"
          >
            {children(items)}
          </ul>
          {query.isFetchNextPageError && (
            <p className="text-sm text-danger-fg">{errorMessage(query.error)}</p>
          )}
          {query.hasNextPage && (
            <Button
              className="self-start"
              loading={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {more}
            </Button>
          )}
        </>
      )}
    </div>
  )
}
