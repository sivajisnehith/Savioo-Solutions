// One business's billing for staff (Phase 4 F): a month's figures, every ledger entry with
// who wrote it, the charged calls, and corrections for staff with billing access.
import { useState, type ReactNode } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { AdminLedgerLine, BillingSummary } from '../../api/types'
import {
  Alert,
  Button,
  ErrorState,
  Skeleton,
  Table,
  TableSkeletonRows,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from '../../components/ui'
import {
  describeRate,
  formatRupees,
  formatSignedRupees,
  monthOrCurrent,
  type Month,
} from '../../lib/billing'
import { formatDateTime } from '../../lib/format'
import { can } from '../../lib/permissions'
import { useCurrentUser } from '../session/current-user'
import { AdjustmentDialog } from '../billing/AdjustmentDialog'
import { MonthPicker } from '../billing/MonthPicker'
import { BILLING_PAGE_SIZE, billingKeys, useBusinessSummary } from '../billing/queries'
import { useBusinessContext } from './business-context'

const ENTRY_LABELS: Record<AdminLedgerLine['entry_type'], string> = {
  usage: 'Call',
  recharge: 'Recharge',
  adjustment: 'Correction',
  payment: 'Payment',
}

function minutesAndSeconds(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function BillingSection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const [params, setParams] = useSearchParams()
  const month = monthOrCurrent(params.get('month'))
  const [correcting, setCorrecting] = useState(false)
  const summary = useBusinessSummary(business.id, month)
  const editable = can(me, 'admin:billing:write')

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthPicker
          month={month}
          onChange={(next) =>
            setParams(next === monthOrCurrent(null) ? {} : { month: next }, { replace: true })
          }
        />
        {editable && <Button onClick={() => setCorrecting(true)}>Correct balance</Button>}
      </div>
      {summary.isError ? (
        <ErrorState
          message={errorMessage(summary.error)}
          requestId={isApiError(summary.error) ? (summary.error.requestId ?? undefined) : undefined}
          onRetry={() => void summary.refetch()}
          retrying={summary.isFetching}
        />
      ) : summary.data ? (
        <Figures summary={summary.data} />
      ) : (
        <Skeleton className="h-24 w-full" />
      )}
      <Ledger businessId={business.id} month={month} />
      <ChargedCalls businessId={business.id} month={month} />
      <AdjustmentDialog
        businessId={business.id}
        businessName={business.display_name}
        open={correcting}
        onOpenChange={setCorrecting}
      />
    </div>
  )
}

function Figures({ summary }: { summary: BillingSummary }) {
  const figures: [string, ReactNode][] = [
    [
      'Credits left now',
      <span key="b" className={summary.balance_paise < 0 ? 'text-danger-fg' : undefined}>
        {formatRupees(summary.balance_paise)}
      </span>,
    ],
    ['Calls charged', summary.calls_charged],
    ['Charged for calls', formatRupees(summary.charged_paise)],
    ['Corrections', formatSignedRupees(summary.adjustments_paise)],
    ['Recharged', formatRupees(summary.recharged_paise)],
    [
      'Spent / monthly limit',
      summary.spend_cap_paise === null
        ? `${formatRupees(summary.spent_paise)} / no limit`
        : `${formatRupees(summary.spent_paise)} / ${formatRupees(summary.spend_cap_paise)}`,
    ],
  ]
  return (
    <section aria-labelledby="month-figures" className="flex flex-col gap-3">
      <h3 id="month-figures" className="sr-only">
        The month in figures
      </h3>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3">
        {figures.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-sm text-text-muted">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {summary.rate_plan ? (
        <p className="text-sm text-text-muted">
          Plan: {summary.rate_plan.name}, {describeRate(summary.rate_plan)}.
        </p>
      ) : (
        <Alert tone="warning" title="No rate plan">
          Calls of this business are not charged until it has one (Rate plan tab).
        </Alert>
      )}
    </section>
  )
}

type Page<T> = { items: T[]; next_cursor: string | null }

function useAdminPages<T>(
  key: readonly unknown[],
  fetchPage: (cursor: string | null, signal: AbortSignal) => Promise<Page<T>>,
) {
  return useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam, signal }) => fetchPage(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  })
}

function Ledger({ businessId, month }: { businessId: string; month: Month }) {
  const query = useAdminPages(billingKeys.ledger(businessId, month), (cursor, signal) =>
    api.get('/admin/businesses/{business_id}/billing/ledger', {
      path: { business_id: businessId },
      query: { month, cursor, limit: BILLING_PAGE_SIZE },
      signal,
    }),
  )
  const items = query.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <section aria-labelledby="ledger-title" className="flex flex-col gap-3">
      <h3 id="ledger-title" className="text-md font-semibold">
        Ledger
      </h3>
      {query.isError && items.length === 0 ? (
        <ErrorState
          message={errorMessage(query.error)}
          requestId={isApiError(query.error) ? (query.error.requestId ?? undefined) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : !query.isPending && items.length === 0 ? (
        <p className="text-text-muted">No entries this month.</p>
      ) : (
        <Table caption="Ledger entries, newest first" busy={query.isFetching}>
          <THead>
            <Tr>
              <Th>When</Th>
              <Th>Entry</Th>
              <Th>By</Th>
              <Th align="right">Change</Th>
              <Th align="right">Balance after</Th>
            </Tr>
          </THead>
          <TBody>
            {query.isPending ? (
              <TableSkeletonRows columns={5} rows={4} />
            ) : (
              items.map((line) => (
                <Tr key={line.id}>
                  <Td className="whitespace-nowrap">
                    <time dateTime={line.created_at}>{formatDateTime(line.created_at)}</time>
                  </Td>
                  <Td>
                    <span className="font-medium">{ENTRY_LABELS[line.entry_type]}</span>
                    {line.call_id && (
                      <code className="ml-2 font-mono text-sm text-text-muted">{line.call_id}</code>
                    )}
                    {line.note && (
                      <span className="block text-sm text-text-muted">{line.note}</span>
                    )}
                  </Td>
                  <Td>{line.created_by ? 'Staff' : 'System'}</Td>
                  <Td numeric>{formatSignedRupees(line.amount_paise)}</Td>
                  <Td numeric>{formatRupees(line.balance_after_paise)}</Td>
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      )}
      {query.hasNextPage && (
        <Button
          className="self-start"
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Show older entries
        </Button>
      )}
    </section>
  )
}

function ChargedCalls({ businessId, month }: { businessId: string; month: Month }) {
  const query = useAdminPages(billingKeys.usage(businessId, month), (cursor, signal) =>
    api.get('/admin/businesses/{business_id}/billing/usage', {
      path: { business_id: businessId },
      query: { month, cursor, limit: BILLING_PAGE_SIZE },
      signal,
    }),
  )
  const items = query.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <section aria-labelledby="usage-title" className="flex flex-col gap-3">
      <h3 id="usage-title" className="text-md font-semibold">
        Charged calls
      </h3>
      {query.isError && items.length === 0 ? (
        <ErrorState
          message={errorMessage(query.error)}
          requestId={isApiError(query.error) ? (query.error.requestId ?? undefined) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : !query.isPending && items.length === 0 ? (
        <p className="text-text-muted">No calls were charged this month.</p>
      ) : (
        <Table caption="Charged calls, newest first" busy={query.isFetching}>
          <THead>
            <Tr>
              <Th>Answered</Th>
              <Th>Call</Th>
              <Th align="right">Length</Th>
              <Th align="right">Steps</Th>
              <Th align="right">Charge</Th>
            </Tr>
          </THead>
          <TBody>
            {query.isPending ? (
              <TableSkeletonRows columns={5} rows={4} />
            ) : (
              items.map((line) => (
                <Tr key={line.call_id}>
                  <Td className="whitespace-nowrap">
                    <time dateTime={line.answered_at}>{formatDateTime(line.answered_at)}</time>
                  </Td>
                  <Td>
                    <span className="font-medium">{line.customer_name ?? 'No name given'}</span>
                    <span className="block font-mono text-sm text-text-muted">
                      {line.call_id} · {line.phone_masked}
                    </span>
                  </Td>
                  <Td numeric>
                    {minutesAndSeconds(line.billable_seconds)}
                    {line.duration_source === 'measured' && (
                      <span className="block text-sm text-text-muted">measured by us</span>
                    )}
                  </Td>
                  <Td numeric>{line.pulses}</Td>
                  <Td numeric>{formatRupees(line.amount_paise)}</Td>
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      )}
      {query.hasNextPage && (
        <Button
          className="self-start"
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Show older calls
        </Button>
      )}
    </section>
  )
}
