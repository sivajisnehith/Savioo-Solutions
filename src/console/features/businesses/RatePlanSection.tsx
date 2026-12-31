// Which rate plan the business is billed on; earlier plans stay in the history.
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { RatePlan } from '../../api/types'
import { Button, ErrorState, Skeleton, Table, TBody, Td, Th, THead, Tr } from '../../components/ui'
import { formatDateTime, formatPaise } from '../../lib/format'
import { can } from '../../lib/permissions'
import { useCurrentUser } from '../session/current-user'
import { CallPricePanel } from '../billing/CallPricePanel'
import { useBusinessContext } from './business-context'
import { useAfterSave } from './form-utils'
import { SaveError } from './forms'
import { businessKeys } from './queries'

function describePlan(plan: RatePlan): string {
  return `${formatPaise(plan.rate_paise_per_minute)} per minute, rounded up to the next ${plan.pulse_seconds} seconds`
}

export function RatePlanSection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const after = useAfterSave(business, 'rate-plan')
  const plans = useQuery({
    queryKey: businessKeys.ratePlans,
    queryFn: ({ signal }) => api.get('/admin/rate-plans', { signal }),
  })
  const assigned = useQuery({
    queryKey: businessKeys.ratePlan(business.id),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}/rate-plan', {
        path: { business_id: business.id },
        signal,
      }),
  })
  const current = assigned.data?.current ?? null
  const [chosen, setChosen] = useState<string | null>(null)
  const selected = chosen ?? current?.rate_plan.id ?? ''
  const assign = useMutation({
    mutationFn: (planId: string) =>
      api.put(
        '/admin/businesses/{business_id}/rate-plan',
        { rate_plan_id: planId },
        { path: { business_id: business.id } },
      ),
    onSuccess: () => {
      setChosen(null)
      after.saved('Rate plan assigned')
    },
  })
  const editable = can(me, 'admin:billing:write')

  const failed = plans.error ?? assigned.error
  if (failed)
    return (
      <ErrorState
        message={errorMessage(failed)}
        requestId={isApiError(failed) ? (failed.requestId ?? undefined) : undefined}
        onRetry={() => {
          void plans.refetch()
          void assigned.refetch()
        }}
      />
    )
  if (!plans.data || !assigned.data) return <Skeleton className="h-32 w-full max-w-form" />

  const offered = plans.data.items.filter((p) => p.is_active || p.id === current?.rate_plan.id)
  return (
    <div className="flex flex-col gap-8">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (selected && selected !== current?.rate_plan.id) assign.mutate(selected)
          else after.saved('No changes to save')
        }}
        className="flex max-w-form flex-col gap-5"
      >
        <h2 className="text-md font-semibold">Rate plan</h2>
        <SaveError error={assign.error} onReload={() => void assigned.refetch()} />
        <fieldset disabled={!editable} className="flex flex-col gap-3">
          <legend className="mb-2 text-base font-medium">
            {current ? 'Plan for calls from now on' : 'Choose the plan to bill this business on'}
          </legend>
          {offered.map((plan) => {
            const name = [
              plan.name,
              plan.id === current?.rate_plan.id ? ' (current)' : '',
              plan.is_active ? '' : ' (no longer offered)',
            ].join('')
            return (
              <div
                key={plan.id}
                className="flex items-start gap-3 rounded-md border border-border p-3 has-checked:border-link"
              >
                <input
                  id={`plan-${plan.id}`}
                  aria-describedby={`plan-${plan.id}-terms`}
                  type="radio"
                  name="rate_plan"
                  value={plan.id}
                  checked={selected === plan.id}
                  onChange={() => setChosen(plan.id)}
                  className="mt-0.5 size-4 accent-accent"
                />
                <div className="flex flex-col gap-0.5">
                  <label htmlFor={`plan-${plan.id}`} className="font-medium">
                    {name}
                  </label>
                  <p id={`plan-${plan.id}-terms`} className="text-sm text-text-muted">
                    {describePlan(plan)}
                  </p>
                </div>
              </div>
            )
          })}
          {!editable && (
            <p className="text-sm text-text-muted">
              Only staff with billing access can change the plan.
            </p>
          )}
        </fieldset>
        {editable && (
          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={assign.isPending}>
              {after.wizard ? 'Save and continue' : 'Assign plan'}
            </Button>
          </div>
        )}
      </form>

      {current && <CallPricePanel id={business.id} name={business.display_name} />}

      {assigned.data.history.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-md font-semibold">History</h3>
          <Table caption="Rate plan history">
            <THead>
              <Tr>
                <Th>Plan</Th>
                <Th>From</Th>
                <Th>Until</Th>
              </Tr>
            </THead>
            <TBody>
              {assigned.data.history.map((a) => (
                <Tr key={a.id}>
                  <Td>{a.rate_plan.name}</Td>
                  <Td className="whitespace-nowrap">{formatDateTime(a.effective_from)}</Td>
                  <Td className="whitespace-nowrap">
                    {a.effective_to ? formatDateTime(a.effective_to) : 'Now'}
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </section>
      )}
    </div>
  )
}
