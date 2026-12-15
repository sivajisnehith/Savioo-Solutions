// Billing across the platform (Phase 4 F): what every business was charged in a month and
// what it has left, a CSV of the same for the accounts, and the rate plans on offer.
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { Download } from 'lucide-react'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { BusinessMonth } from '../../api/types'
import {
  Button,
  buttonClasses,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
  StatusBadge,
  Table,
  TableSkeletonRows,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from '../../components/ui'
import { describeRate, formatRupees, monthOrCurrent, type Month } from '../../lib/billing'
import { can } from '../../lib/permissions'
import { useCurrentUser } from '../session/current-user'
import { businessKeys } from '../businesses/queries'
import { STATUS_LABELS, STATUS_TONES } from '../businesses/status'
import { MonthPicker } from './MonthPicker'
import { csvHref, useAllBusinesses } from './queries'
import { RatePlanDialog } from './RatePlanDialog'

const COLUMNS = 6

/** "4 min 50 s" of talk time, or "—" for none. */
function talkTime(seconds: number): string {
  if (seconds === 0) return '—'
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return minutes ? `${minutes} min${rest ? ` ${rest} s` : ''}` : `${rest} s`
}

export function BillingPage() {
  const [params, setParams] = useSearchParams()
  const month = monthOrCurrent(params.get('month'))
  return (
    <>
      <PageHeader
        title="Billing"
        description="What each business was charged in a month and the credits it has left. Months are in India time."
        actions={
          <a href={csvHref(month)} download className={buttonClasses('secondary')}>
            <Download aria-hidden="true" className="size-4" />
            Download CSV
          </a>
        }
      />
      <MonthPicker
        month={month}
        onChange={(next) => setParams(next === monthOrCurrent(null) ? {} : { month: next })}
      />
      <MonthTable month={month} />
      <RatePlans />
    </>
  )
}

function MonthTable({ month }: { month: Month }) {
  const query = useAllBusinesses(month)
  if (query.isError) {
    return (
      <ErrorState
        message={errorMessage(query.error)}
        requestId={isApiError(query.error) ? (query.error.requestId ?? undefined) : undefined}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    )
  }
  const items = query.data?.items ?? []
  if (query.data && items.length === 0) {
    return (
      <EmptyState title="No businesses to bill yet.">
        Businesses appear here once they are created.
      </EmptyState>
    )
  }
  const stale = query.isPlaceholderData
  return (
    <Table caption={`Billing for each business`} busy={query.isFetching}>
      <THead>
        <Tr>
          <Th>Business</Th>
          <Th>Status</Th>
          <Th align="right">Calls charged</Th>
          <Th align="right">Talk time</Th>
          <Th align="right">Charged</Th>
          <Th align="right">Credits left now</Th>
        </Tr>
      </THead>
      <TBody>
        {query.isPending ? (
          <TableSkeletonRows columns={COLUMNS} rows={4} />
        ) : (
          <>
            {items.map((row) => (
              <BusinessRow key={row.business_id} row={row} month={month} dim={stale} />
            ))}
            <Tr>
              <Td className="font-semibold">Total</Td>
              <Td />
              <Td numeric className="font-semibold">
                {items.reduce((n, r) => n + r.calls_charged, 0)}
              </Td>
              <Td numeric className="font-semibold">
                {talkTime(items.reduce((n, r) => n + r.billable_seconds, 0))}
              </Td>
              <Td numeric className="font-semibold">
                {formatRupees(query.data?.total_charged_paise ?? 0)}
              </Td>
              <Td />
            </Tr>
          </>
        )}
      </TBody>
    </Table>
  )
}

function BusinessRow({ row, month, dim }: { row: BusinessMonth; month: Month; dim: boolean }) {
  const status = row.status as keyof typeof STATUS_LABELS
  return (
    <Tr className={dim ? 'opacity-60' : undefined}>
      <Td>
        <Link
          to={`/businesses/${row.business_id}/billing?month=${month}`}
          className="inline-flex min-h-7 items-center font-medium text-link hover:underline focus-visible:underline"
        >
          {row.display_name}
        </Link>
      </Td>
      <Td>
        <StatusBadge tone={STATUS_TONES[status] ?? 'neutral'}>
          {STATUS_LABELS[status] ?? row.status}
        </StatusBadge>
      </Td>
      <Td numeric>{row.calls_charged}</Td>
      <Td numeric>{talkTime(row.billable_seconds)}</Td>
      <Td numeric>{formatRupees(row.charged_paise)}</Td>
      <Td numeric className={row.balance_paise < 0 ? 'text-danger-fg' : undefined}>
        {formatRupees(row.balance_paise)}
      </Td>
    </Tr>
  )
}

function RatePlans() {
  const me = useCurrentUser()
  const [creating, setCreating] = useState(false)
  const plans = useQuery({
    queryKey: businessKeys.ratePlans,
    queryFn: ({ signal }) => api.get('/admin/rate-plans', { signal }),
  })
  const editable = can(me, 'admin:billing:write')
  return (
    <section aria-labelledby="rate-plans" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="rate-plans" className="text-md font-semibold">
          Rate plans
        </h2>
        {editable && <Button onClick={() => setCreating(true)}>New rate plan</Button>}
      </div>
      {plans.isError ? (
        <ErrorState
          message={errorMessage(plans.error)}
          requestId={isApiError(plans.error) ? (plans.error.requestId ?? undefined) : undefined}
          onRetry={() => void plans.refetch()}
          retrying={plans.isFetching}
        />
      ) : !plans.data ? (
        <Skeleton className="h-24 w-full" />
      ) : (
        <Table caption="Rate plans on offer">
          <THead>
            <Tr>
              <Th>Name</Th>
              <Th>Price</Th>
              <Th>Offered</Th>
            </Tr>
          </THead>
          <TBody>
            {plans.data.items.map((plan) => (
              <Tr key={plan.id}>
                <Td className="font-medium">{plan.name}</Td>
                <Td>{describeRate(plan)}</Td>
                <Td>{plan.is_active ? 'Yes' : 'No longer offered'}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      )}
      <p className="text-sm text-text-muted">
        A plan is given to a business on its Rate plan tab. Plans are never edited: make a new one
        to change a price.
      </p>
      <RatePlanDialog open={creating} onOpenChange={setCreating} />
    </section>
  )
}
