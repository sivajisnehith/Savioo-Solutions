import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import {
  Button,
  ErrorState,
  Skeleton,
  Table,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from '../../components/ui/index.ts'
import { describeRate } from '../../lib/billing.ts'
import { can } from '../../lib/permissions.ts'
import { useCurrentUser } from '../session/current-user.ts'
import { businessKeys } from '../businesses/queries.ts'
import { RatePlanDialog } from './RatePlanDialog.tsx'

export function RatePlans() {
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
