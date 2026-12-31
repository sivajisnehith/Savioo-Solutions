// Calls: the business's calls, newest first (Phase 3 F-5). Each opens its own page with
// the transcript. A live call in the list keeps the list fresh until it ends.
import { useInfiniteQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { api } from '../api/client'
import { errorMessage, isApiError } from '../api/errors'
import {
  Button,
  buttonClasses,
  EmptyState,
  ErrorState,
  OWNER_APP_NAME,
  PageHeader,
  Skeleton,
} from '../components/ui'
import { useCurrentUser } from '../features/session/current-user'
import { cx } from '../lib/cx'
import { useDelayedFlag } from '../lib/useDelayedFlag'
import { callKeys, whileLive } from './calls/call-queries'
import { CallTable } from './calls/CallTable'
import { NoBusiness } from './NoBusiness'
import { activeBusiness } from './owner-session'

const PAGE_SIZE = 20

export function HistoryPage() {
  const me = useCurrentUser()
  return (
    <>
      <PageHeader
        title="Calls"
        description="Every call your agent made, newest first. Times are in IST."
        app={OWNER_APP_NAME}
      />
      {activeBusiness(me) ? <CallList /> : <NoBusiness />}
    </>
  )
}

const SHOW = 'show'
const NEEDS_TEAM = 'needs-team'

function CallList() {
  const [params, setParams] = useSearchParams()
  const needsTeam = params.get(SHOW) === NEEDS_TEAM
  const show = (team: boolean) => setParams(team ? { [SHOW]: NEEDS_TEAM } : {}, { replace: true })
  const calls = useInfiniteQuery({
    queryKey: callKeys.history(needsTeam),
    queryFn: ({ pageParam, signal }) =>
      api.get('/calls', {
        query: { cursor: pageParam, limit: PAGE_SIZE, ...(needsTeam && { needs_team: true }) },
        signal,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
    refetchInterval: (query) => whileLive(query.state.data?.pages.flatMap((p) => p.items)),
  })
  const slow = useDelayedFlag(calls.isPending)
  const items = calls.data?.pages.flatMap((p) => p.items) ?? []

  if (calls.isPending) {
    return slow ? (
      <div className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    ) : null
  }
  if (calls.isError && items.length === 0) {
    return (
      <ErrorState
        message={errorMessage(calls.error)}
        requestId={isApiError(calls.error) ? (calls.error.requestId ?? undefined) : undefined}
        onRetry={() => void calls.refetch()}
        retrying={calls.isFetching}
      />
    )
  }
  if (items.length === 0 && needsTeam) {
    return (
      <div className="flex flex-col gap-4">
        <Filter needsTeam onShow={show} />
        <EmptyState title="Nothing left for your team to do.">
          Calls that need something from you, like a call back, are listed here.
        </EmptyState>
      </div>
    )
  }
  if (items.length === 0) {
    return (
      <EmptyState
        title="No calls yet."
        action={
          <Link to="/" className={buttonClasses('primary', 'md')}>
            Call a customer
          </Link>
        }
      >
        Calls your agent makes are listed here, with what was said.
      </EmptyState>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      {/* Without summaries nothing says which calls need the team. */}
      {(needsTeam || items.some((call) => call.summary)) && (
        <Filter needsTeam={needsTeam} onShow={show} />
      )}
      <CallTable calls={items} />
      {calls.isFetchNextPageError && (
        <p className="text-sm text-danger-fg">{errorMessage(calls.error)}</p>
      )}
      {calls.hasNextPage && (
        <Button
          className="self-start"
          loading={calls.isFetchingNextPage}
          onClick={() => void calls.fetchNextPage()}
        >
          Show older calls
        </Button>
      )}
    </div>
  )
}

type FilterProps = { readonly needsTeam: boolean; readonly onShow: (team: boolean) => void }

function Filter({ needsTeam, onShow }: FilterProps) {
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">Show</legend>
      <FilterButton pressed={!needsTeam} onClick={() => onShow(false)}>
        All calls
      </FilterButton>
      <FilterButton pressed={needsTeam} onClick={() => onShow(true)}>
        Needs your team
      </FilterButton>
    </fieldset>
  )
}

type FilterButtonProps = {
  readonly pressed: boolean
  readonly onClick: () => void
  readonly children: string
}

function FilterButton({ pressed, onClick, children }: FilterButtonProps) {
  return (
    <Button
      size="sm"
      aria-pressed={pressed}
      onClick={onClick}
      className={cx(pressed && 'border-link bg-selected text-link')}
    >
      {children}
    </Button>
  )
}
