import { useState } from 'react'
import { errorMessage, isApiError } from '../api/errors.ts'
import { Alert, Button, ErrorState, Skeleton } from '../components/ui/index.ts'
import {
  currentMonth,
  describeRate,
  formatRupees,
  minimumBalancePaise,
  minutesAffordable,
} from '../lib/billing.ts'
import { useDelayedFlag } from '../lib/useDelayedFlag.ts'
import { useCurrentUser } from '../features/session/current-user.ts'
import { useRecharges, useSummary } from './billing/billing-queries.ts'
import { RechargeDialog } from './billing/RechargeDialog.tsx'

/** The credits left, and buying more. The same on Overview and Usage. */
export function Credits() {
  const canRecharge = useCurrentUser().permissions.includes('billing:recharge')
  const [buying, setBuying] = useState(false)
  return (
    <>
      <Balance canRecharge={canRecharge} onRecharge={() => setBuying(true)} />
      <RechargeDialog open={buying} onOpenChange={setBuying} />
    </>
  )
}

function Balance({
  canRecharge,
  onRecharge,
}: {
  readonly canRecharge: boolean
  readonly onRecharge: () => void
}) {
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
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-border bg-surface p-4 sm:p-5">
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
          <Button variant={tooLow ? 'primary' : 'secondary'} onClick={onRecharge}>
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
