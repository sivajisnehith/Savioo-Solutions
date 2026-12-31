import { ChevronLeft, ChevronRight } from 'lucide-react'
import { errorMessage, isApiError } from '../api/errors.ts'
import type { BillingSummary } from '../api/types.ts'
import { Alert, ErrorState, IconButton, Skeleton } from '../components/ui/index.ts'
import { formatMonth, formatRupees, shiftMonth, type Month } from '../lib/billing.ts'
import { useSummary } from './billing/billing-queries.ts'
import { formatDuration } from './calls/call-format.ts'
import { ChargedCalls } from './UsageCalls.tsx'
import { CreditHistory } from './UsageLedger.tsx'

export function MonthSection({
  month,
  latest,
  onMonth,
}: {
  readonly month: Month
  readonly latest: boolean
  readonly onMonth: (month: Month) => void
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
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <ChargedCalls month={month} />
        <CreditHistory month={month} />
      </div>
    </section>
  )
}

export function MonthFigures({ summary }: { readonly summary: BillingSummary }) {
  const cap = summary.spend_cap_paise
  const figures: [string, string][] = [
    ['Calls charged', String(summary.calls_charged)],
    ['Talk time', summary.billable_seconds ? formatDuration(summary.billable_seconds) : '0 min'],
    ['Spent', formatRupees(summary.spent_paise)],
  ]
  if (cap !== null) figures.push(['Monthly limit', `${formatRupees(cap)}`])
  return (
    <div className="@container flex flex-col gap-2">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 @lg:grid-cols-4">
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
