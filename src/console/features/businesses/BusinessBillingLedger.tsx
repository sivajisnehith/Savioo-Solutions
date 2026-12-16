import { api } from '../../api/client.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import type { AdminLedgerLine } from '../../api/types.ts'
import {
  Button,
  ErrorState,
  Table,
  TableSkeletonRows,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from '../../components/ui/index.ts'
import { formatRupees, formatSignedRupees, type Month } from '../../lib/billing.ts'
import { formatDateTime } from '../../lib/format.ts'
import { BILLING_PAGE_SIZE, billingKeys } from '../billing/queries.ts'
import { useAdminPages } from './useBusinessBillingPages.ts'

const ENTRY_LABELS: Record<AdminLedgerLine['entry_type'], string> = {
  usage: 'Call',
  recharge: 'Recharge',
  adjustment: 'Correction',
  payment: 'Payment',
}

export function Ledger({
  businessId,
  month,
}: {
  readonly businessId: string
  readonly month: Month
}) {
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
