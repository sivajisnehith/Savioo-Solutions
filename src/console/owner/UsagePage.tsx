// Usage and credits (Phase 4 F): the credits left and a way to buy more, then a month's
// charged calls and every change to the balance. Months are calendar months in India;
// the month shown lives in the address (?month=2026-11), so Back and links work.
import { useState, type ReactNode } from 'react'
import {
  useInfiniteQuery,
  type InfiniteData,
  type UseInfiniteQueryResult,
} from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '../api/client'
import { errorMessage, isApiError } from '../api/errors'
import type { BillingSummary, LedgerLine, Recharge, UsageLine } from '../api/types'
import {
  Alert,
  Button,
  ErrorState,
  IconButton,
  OWNER_APP_NAME,
  PageHeader,
  Skeleton,
  StatusBadge,
  type BadgeTone,
} from '../components/ui'
import { useCurrentUser } from '../features/session/current-user'
import {
  currentMonth,
  describeRate,
  formatMonth,
  formatRupees,
  formatSignedRupees,
  monthOrCurrent,
  minimumBalancePaise,
  minutesAffordable,
  shiftMonth,
  type Month,
} from '../lib/billing'
import { cx } from '../lib/cx'
import { formatDate } from '../lib/format'
import { useDelayedFlag } from '../lib/useDelayedFlag'
import { billingKeys, useRecharges, useSummary } from './billing/billing-queries'
import { RechargeDialog } from './billing/RechargeDialog'
import { RechargeStatus } from './billing/RechargeStatus'
import { formatCallTime, formatClock, formatDuration, phoneEnding } from './calls/call-format'
import { NoBusiness } from './NoBusiness'
import { activeBusiness } from './owner-session'

const PAGE_SIZE = 20
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function UsagePage() {
  const me = useCurrentUser()
  return (
    <>
      <PageHeader
        title="Usage and credits"
        description="What your calls cost and the credits you have left. Times are in IST."
        app={OWNER_APP_NAME}
      />
      {activeBusiness(me) ? <Usage /> : <NoBusiness />}
    </>
  )
}

function Usage() {
  const me = useCurrentUser()
  const [params, setParams] = useSearchParams()
  const thisMonth = currentMonth()
  const month = monthOrCurrent(params.get('month'))
  const rechargeId = params.get('recharge')
  const [buying, setBuying] = useState(false)

  function update(change: (next: URLSearchParams) => void) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        change(next)
        return next
      },
      { replace: true },
    )
  }

  return (
    <>
      {rechargeId && UUID.test(rechargeId) && (
        <RechargeStatus
          id={rechargeId}
          // Razorpay adds its own parameters to the return address; drop them too.
          onDismiss={() => setParams(month === thisMonth ? {} : { month }, { replace: true })}
        />
      )}
      <Balance
        canRecharge={me.permissions.includes('billing:recharge')}
        onRecharge={() => setBuying(true)}
      />
      <RechargeDialog open={buying} onOpenChange={setBuying} />
      <MonthSection
        month={month}
        latest={month === thisMonth}
        onMonth={(next) =>
          update((p) => (next === thisMonth ? p.delete('month') : p.set('month', next)))
        }
      />
      <Recharges />
    </>
  )
}

// --- the balance -------------------------------------------------------------------------

function Balance({ canRecharge, onRecharge }: { canRecharge: boolean; onRecharge: () => void }) {
  const summary = useSummary(currentMonth())
  const recharges = useRecharges()
  const slow = useDelayedFlag(summary.isPending)

  if (summary.isPending) return slow ? <Skeleton className="h-28 w-full" /> : null
  if (summary.isError) {
    return (
      <ErrorState
        message={errorMessage(summary.error)}
        requestId={isApiError(summary.error) ? (summary.error.requestId ?? undefined) : undefined}
        onRetry={() => void summary.refetch()}
        retrying={summary.isFetching}
      />
    )
  }
  const { balance_paise: balance, rate_plan: plan } = summary.data
  const minutes = plan ? minutesAffordable(balance, plan) : null
  const tooLow = plan !== null && minutes !== null && balance < minimumBalancePaise(plan)
  const available = recharges.data?.available ?? false

  return (
    <section aria-labelledby="credits-left" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-col gap-1">
          <h2 id="credits-left" className="text-sm font-medium text-text-muted">
            Credits left
          </h2>
          <p className="text-2xl font-semibold tabular-nums">
            {formatRupees(Math.max(balance, 0))}
          </p>
          {balance < 0 && (
            <p className="text-sm text-danger-fg">
              Your business owes {formatRupees(-balance)} for calls made before credits were added.
            </p>
          )}
          {plan && (
            <p className="text-sm text-text-muted">
              {minutes === null
                ? 'Calls on your plan are free.'
                : `Enough for about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} of calls at ${describeRate(plan)}.`}
            </p>
          )}
        </div>
        {canRecharge && available && (
          <Button variant="primary" onClick={onRecharge}>
            Recharge
          </Button>
        )}
      </div>
      {plan && tooLow && (
        <Alert tone="warning" title="Not enough credits to start a call.">
          A call needs at least {formatRupees(minimumBalancePaise(plan))}.
          {canRecharge && available
            ? ' Recharge to keep calling.'
            : ' Ask your Savioo contact to add credits.'}
        </Alert>
      )}
      {canRecharge && recharges.isSuccess && !available && !tooLow && (
        <p className="text-sm text-text-muted">
          Buying credits online is not open yet. Ask your Savioo contact to add credits.
        </p>
      )}
    </section>
  )
}

// --- one month ---------------------------------------------------------------------------

function MonthSection({
  month,
  latest,
  onMonth,
}: {
  month: Month
  latest: boolean
  onMonth: (month: Month) => void
}) {
  const summary = useSummary(month)
  return (
    <section aria-labelledby="month-title" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="month-title" className="text-md font-semibold" aria-live="polite">
          {formatMonth(month)}
        </h2>
        <div className="flex gap-1">
          <IconButton
            label="Earlier month"
            icon={<ChevronLeft aria-hidden="true" className="size-4" />}
            onClick={() => onMonth(shiftMonth(month, -1))}
          />
          {!latest && (
            <IconButton
              label="Later month"
              icon={<ChevronRight aria-hidden="true" className="size-4" />}
              onClick={() => onMonth(shiftMonth(month, 1))}
            />
          )}
        </div>
      </div>
      {summary.isError ? (
        <ErrorState
          message={errorMessage(summary.error)}
          requestId={isApiError(summary.error) ? (summary.error.requestId ?? undefined) : undefined}
          onRetry={() => void summary.refetch()}
          retrying={summary.isFetching}
        />
      ) : summary.data ? (
        <MonthFigures summary={summary.data} />
      ) : (
        <Skeleton className="h-16 w-full" />
      )}
      <ChargedCalls month={month} />
      <CreditHistory month={month} />
    </section>
  )
}

function MonthFigures({ summary }: { summary: BillingSummary }) {
  const cap = summary.spend_cap_paise
  const figures: [string, string][] = [
    ['Calls charged', String(summary.calls_charged)],
    ['Talk time', summary.billable_seconds ? formatDuration(summary.billable_seconds) : '0 min'],
    ['Spent', formatRupees(summary.spent_paise)],
  ]
  if (cap !== null) figures.push(['Monthly limit', `${formatRupees(cap)}`])
  return (
    <div className="flex flex-col gap-2">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        {figures.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-sm text-text-muted">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {cap !== null && summary.spent_paise >= cap && (
        <Alert tone="warning" title="This month's spending limit is reached.">
          New calls start again next month, or when Savioo raises the limit.
        </Alert>
      )}
    </div>
  )
}

type Page<T> = { items: T[]; next_cursor: string | null }
type Pages<T> = UseInfiniteQueryResult<InfiniteData<Page<T>>>

function usePages<T>(
  key: readonly unknown[],
  fetchPage: (cursor: string | null, signal: AbortSignal) => Promise<Page<T>>,
): Pages<T> {
  return useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam, signal }) => fetchPage(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  })
}

function PagedList<T>({
  title,
  query,
  empty,
  more,
  children,
}: {
  title: string
  query: Pages<T>
  empty: string
  more: string
  /** One <li> per loaded item. */
  children: (items: T[]) => ReactNode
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

function ChargedCalls({ month }: { month: Month }) {
  const query = usePages<UsageLine>(billingKeys.usage(month), (cursor, signal) =>
    api.get('/billing/usage', { query: { month, cursor, limit: PAGE_SIZE }, signal }),
  )
  return (
    <PagedList
      title="Charged calls"
      query={query}
      empty="No calls were charged this month. Only answered calls are charged."
      more="Show more calls"
    >
      {(lines) =>
        lines.map((line) => (
          <li key={line.call_id}>
            <UsageRow line={line} />
          </li>
        ))
      }
    </PagedList>
  )
}

function UsageRow({ line }: { line: UsageLine }) {
  return (
    <Link
      to={`/history/${encodeURIComponent(line.call_id)}`}
      className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-subtle"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-medium">{line.customer_name ?? 'No name given'}</span>
        <span className="text-sm text-text-muted">
          <time dateTime={line.answered_at}>{formatCallTime(line.answered_at)}</time>
          {' · '}
          {phoneEnding(line.phone_masked)}
          {' · '}
          <span className="tabular-nums">{formatClock(line.billable_seconds)}</span>
        </span>
      </div>
      <span className="shrink-0 font-medium tabular-nums">{formatRupees(line.amount_paise)}</span>
    </Link>
  )
}

function ledgerLabel(line: LedgerLine): string {
  switch (line.entry_type) {
    case 'usage':
      return 'Call'
    case 'recharge':
      return 'Credits bought'
    case 'adjustment':
      return line.amount_paise > 0 ? 'Credit from Savioo' : 'Charge from Savioo'
    default:
      return 'Payment'
  }
}

function CreditHistory({ month }: { month: Month }) {
  const query = usePages<LedgerLine>(billingKeys.ledger(month), (cursor, signal) =>
    api.get('/billing/ledger', { query: { month, cursor, limit: PAGE_SIZE }, signal }),
  )
  return (
    <PagedList
      title="Credit history"
      query={query}
      empty="Your credits did not change this month."
      more="Show more"
    >
      {(lines) =>
        lines.map((line) => (
          <li key={line.id}>
            <LedgerRow line={line} />
          </li>
        ))
      }
    </PagedList>
  )
}

function LedgerRow({ line }: { line: LedgerLine }) {
  const body = (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium">{ledgerLabel(line)}</span>
        <span className="text-sm text-text-muted">
          <time dateTime={line.created_at}>{formatCallTime(line.created_at)}</time>
          {line.note && line.entry_type === 'adjustment' && <> · {line.note}</>}
        </span>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <span
          className={cx('font-medium tabular-nums', line.amount_paise > 0 && 'text-success-fg')}
        >
          {formatSignedRupees(line.amount_paise)}
        </span>
        <span className="text-sm text-text-muted tabular-nums">
          Left: {formatRupees(line.balance_after_paise)}
        </span>
      </div>
    </>
  )
  return line.call_id ? (
    <Link
      to={`/history/${encodeURIComponent(line.call_id)}`}
      className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-subtle"
    >
      {body}
    </Link>
  ) : (
    <div className="flex min-h-14 items-center gap-3 px-4 py-3">{body}</div>
  )
}

// --- recharges ---------------------------------------------------------------------------

const RECHARGE_STATUS: Record<Recharge['status'], { label: string; tone: BadgeTone }> = {
  pending: { label: 'Starting', tone: 'neutral' },
  created: { label: 'Waiting for payment', tone: 'info' },
  paid: { label: 'Paid', tone: 'success' },
  expired: { label: 'Not paid', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  failed: { label: 'Could not start', tone: 'danger' },
}

function Recharges() {
  const recharges = useRecharges()
  const items = recharges.data?.items ?? []
  if (items.length === 0) return null
  return (
    <section aria-labelledby="recharges-title" className="flex flex-col gap-3">
      <h2 id="recharges-title" className="text-md font-semibold">
        Recharges
      </h2>
      <ul
        aria-label="Recharges"
        className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface"
      >
        {items.map((r) => (
          <li key={r.id} className="flex min-h-14 flex-wrap items-center gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-medium tabular-nums">{formatRupees(r.amount_paise)}</span>
              <span className="text-sm text-text-muted">
                <time dateTime={r.created_at}>{formatDate(r.created_at)}</time>
              </span>
            </div>
            <StatusBadge tone={RECHARGE_STATUS[r.status].tone}>
              {RECHARGE_STATUS[r.status].label}
            </StatusBadge>
            {r.status === 'created' && r.payment_url && (
              <a href={r.payment_url} className="text-sm font-medium text-link underline">
                Pay now
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
