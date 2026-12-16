import { Link } from 'react-router'
import { errorMessage, isApiError } from '../../api/errors.ts'
import type { BusinessMonth } from '../../api/types.ts'
import {
  EmptyState,
  ErrorState,
  StatusBadge,
  Table,
  TableSkeletonRows,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from '../../components/ui/index.ts'
import { formatRupees, type Month } from '../../lib/billing.ts'
import { STATUS_LABELS, STATUS_TONES } from '../businesses/status.ts'
import { useAllBusinesses } from './queries.ts'

const COLUMNS = 6

function talkTime(seconds: number): string {
  if (seconds === 0) return '—'
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return minutes ? `${minutes} min${rest ? ` ${rest} s` : ''}` : `${rest} s`
}

export function MonthTable({ month }: { readonly month: Month }) {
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

function BusinessRow({
  row,
  month,
  dim,
}: {
  readonly row: BusinessMonth
  readonly month: Month
  readonly dim: boolean
}) {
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
