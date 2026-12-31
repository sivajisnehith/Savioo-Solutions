import { useState } from 'react'
import { errorMessage, isApiError } from '../../api/errors.ts'
import {
  Button,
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
import type { ProviderCost } from '../../api/types.ts'
import { formatRupees } from '../../lib/billing.ts'
import { formatDate } from '../../lib/format.ts'
import { COST_LABELS } from './cost-labels.ts'
import { useProviderCosts } from './cost-queries.ts'
import { ProviderCostDialog } from './ProviderCostDialog.tsx'

export function ProviderCosts() {
  const costs = useProviderCosts()
  const [adding, setAdding] = useState(false)
  return (
    <section aria-labelledby="provider-costs" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="provider-costs" className="text-md font-semibold">
          What providers charge us
        </h2>
        <Button onClick={() => setAdding(true)}>Add a cost</Button>
      </div>
      {costs.isError ? (
        <ErrorState
          message={errorMessage(costs.error)}
          requestId={isApiError(costs.error) ? (costs.error.requestId ?? undefined) : undefined}
          onRetry={() => void costs.refetch()}
          retrying={costs.isFetching}
        />
      ) : !costs.data ? (
        <Skeleton className="h-24 w-full" />
      ) : costs.data.items.length === 0 ? (
        <EmptyState title="No costs entered yet.">
          The profit estimate needs what we pay for phone, speech and AI.
        </EmptyState>
      ) : (
        <CostTable items={costs.data.items} />
      )}
      {adding && <ProviderCostDialog onClose={() => setAdding(false)} />}
    </section>
  )
}

function CostTable({ items }: { readonly items: readonly ProviderCost[] }) {
  return (
    <Table caption="Provider costs, newest first for each item">
      <THead>
        <Tr>
          <Th>Cost</Th>
          <Th>Model</Th>
          <Th align="right">Amount</Th>
          <Th>From</Th>
          <Th>Source</Th>
        </Tr>
      </THead>
      <TBody>
        {items.map((cost) => (
          <Tr key={cost.id}>
            <Td>{COST_LABELS[cost.item]}</Td>
            <Td className="font-mono text-sm">{cost.model || '—'}</Td>
            <Td numeric>{formatRupees(cost.amount_paise)}</Td>
            <Td className="whitespace-nowrap">{formatDate(cost.starts_at)}</Td>
            <Td>{cost.source}</Td>
          </Tr>
        ))}
      </TBody>
    </Table>
  )
}
