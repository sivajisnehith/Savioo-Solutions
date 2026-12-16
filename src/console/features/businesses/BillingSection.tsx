import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { Button, ErrorState, Skeleton } from '../../components/ui/index.ts'
import { monthOrCurrent } from '../../lib/billing.ts'
import { can } from '../../lib/permissions.ts'
import { useCurrentUser } from '../session/current-user.ts'
import { AdjustmentDialog } from '../billing/AdjustmentDialog.tsx'
import { MonthPicker } from '../billing/MonthPicker.tsx'
import { useBusinessSummary } from '../billing/queries.ts'
import { useBusinessContext } from './business-context.ts'
import { Figures } from './BusinessBillingFigures.tsx'
import { Ledger } from './BusinessBillingLedger.tsx'
import { ChargedCalls } from './BusinessBillingCalls.tsx'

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
