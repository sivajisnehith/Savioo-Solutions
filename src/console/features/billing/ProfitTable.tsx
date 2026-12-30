import { errorMessage, isApiError } from '../../api/errors.ts'
import type { Profit } from '../../api/types.ts'
import {
  Alert,
  buttonClasses,
  EmptyState,
  ErrorState,
  Skeleton,
  Table,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from '../../components/ui/index.ts'
import { formatRupees, type Month } from '../../lib/billing.ts'
import { describeCost } from './cost-labels.ts'
import { profitCsvHref, useProfit } from './cost-queries.ts'

export function ProfitTable({ month }: { readonly month: Month }) {
  const query = useProfit(month)
  return (
    <section aria-labelledby="profit" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="profit" className="text-md font-semibold">
          What is left (estimate)
        </h2>
        <a href={profitCsvHref(month)} download className={buttonClasses('secondary')}>
          Download profit CSV
        </a>
      </div>
      <p className="text-sm text-text-muted">
        Income less what the calls cost us at the prices below. Not included: channel rent, servers,
        unanswered calls and corrections. The providers’ invoices are the truth.
      </p>
      {query.isError ? (
        <ErrorState
          message={errorMessage(query.error)}
          requestId={isApiError(query.error) ? (query.error.requestId ?? undefined) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : !query.data ? (
        <Skeleton className="h-24 w-full" />
      ) : (
        <ProfitRows data={query.data} busy={query.isFetching} />
      )}
    </section>
  )
}

function ProfitRows({ data, busy }: { readonly data: Profit; readonly busy: boolean }) {
  if (data.items.length === 0) {
    return <EmptyState title="No answered calls in this month." />
  }
  const missing = [...new Set(data.items.flatMap((row) => row.missing_costs))]
  return (
    <>
      {missing.length > 0 && (
        <Alert tone="warning" title="Costs are too low in this estimate">
          Enter what we pay for {missing.map(describeCost).join(', ')}.
        </Alert>
      )}
      <Table caption="What is left for each business" busy={busy}>
        <THead>
          <Tr>
            <Th>Business</Th>
            <Th align="right">Answered calls</Th>
            <Th align="right">Income</Th>
            <Th align="right">Phone</Th>
            <Th align="right">Speech</Th>
            <Th align="right">AI model</Th>
            <Th align="right">Left</Th>
          </Tr>
        </THead>
        <TBody>
          {data.items.map((row) => (
            <Tr key={row.business_id}>
              <Td className="font-medium">{row.display_name}</Td>
              <Td numeric>{row.calls}</Td>
              <Td numeric>{formatRupees(row.income_paise)}</Td>
              <Td numeric>{formatRupees(row.phone_paise)}</Td>
              <Td numeric>{formatRupees(row.speech_paise)}</Td>
              <Td numeric>{formatRupees(row.ai_paise)}</Td>
              <Left paise={row.left_paise} />
            </Tr>
          ))}
          <Tr>
            <Td className="font-semibold">Total</Td>
            <Td />
            <Td numeric className="font-semibold">
              {formatRupees(data.total_income_paise)}
            </Td>
            <Td />
            <Td />
            <Td />
            <Left paise={data.total_left_paise} />
          </Tr>
        </TBody>
      </Table>
    </>
  )
}

function Left({ paise }: { readonly paise: number }) {
  return (
    <Td numeric className={paise < 0 ? 'font-semibold text-danger-fg' : 'font-semibold'}>
      {formatRupees(paise)}
    </Td>
  )
}
