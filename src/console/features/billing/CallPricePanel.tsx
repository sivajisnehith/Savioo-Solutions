import { useState } from 'react'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { Button, ErrorState, Skeleton } from '../../components/ui/index.ts'
import { formatRupees } from '../../lib/billing.ts'
import { can } from '../../lib/permissions.ts'
import { useCurrentUser } from '../session/current-user.ts'
import { usePrices } from './price-api.ts'
import { PriceDialog } from './PriceDialog.tsx'
import { PriceHistory } from './PriceHistory.tsx'

/** What one business pays a minute now, and the prices set for it alone. */
export function CallPricePanel({ id, name }: { readonly id: string; readonly name: string }) {
  const me = useCurrentUser()
  const target = { kind: 'business', id, name } as const
  const prices = usePrices(target)
  const [changing, setChanging] = useState(false)
  if (prices.isError) {
    return (
      <ErrorState
        message={errorMessage(prices.error)}
        requestId={isApiError(prices.error) ? (prices.error.requestId ?? undefined) : undefined}
        onRetry={() => void prices.refetch()}
        retrying={prices.isFetching}
      />
    )
  }
  if (!prices.data) return <Skeleton className="h-24 w-full max-w-form" />
  const { rate_paise_per_minute: rate, source, items } = prices.data
  return (
    <section aria-labelledby="call-price" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="call-price" className="text-md font-semibold">
          Call price
        </h2>
        {can(me, 'admin:billing:write') && (
          <Button onClick={() => setChanging(true)}>Change price</Button>
        )}
      </div>
      <p>
        <strong className="font-semibold">{formatRupees(rate)} per minute</strong> now,{' '}
        {source === 'business' ? 'set for this business only.' : 'from its rate plan.'}
      </p>
      {items.length > 0 && (
        <PriceHistory items={items} caption="Prices set for this business, latest start first" />
      )}
      {changing && <PriceDialog target={target} onClose={() => setChanging(false)} />}
    </section>
  )
}
