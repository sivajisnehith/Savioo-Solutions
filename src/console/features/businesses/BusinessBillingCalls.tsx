import { api } from '../../api/client.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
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
import { formatRupees, type Month } from '../../lib/billing.ts'
import { formatDateTime } from '../../lib/format.ts'
import { BILLING_PAGE_SIZE, billingKeys } from '../billing/queries.ts'
import { useAdminPages } from './useBusinessBillingPages.ts'

function minutesAndSeconds(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function ChargedCalls({
  businessId,
  month,
}: {
  readonly businessId: string
  readonly month: Month
}) {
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
