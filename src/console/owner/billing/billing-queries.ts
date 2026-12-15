// The owner's billing in the query cache. A recharge in progress is polled until Razorpay
// confirms it (or it expires); then the balance and ledger are read again.
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { Recharge } from '../../api/types'
import type { Month } from '../../lib/billing'

export const billingKeys = {
  all: ['owner', 'billing'] as const,
  summary: (month: Month) => ['owner', 'billing', 'summary', month] as const,
  usage: (month: Month) => ['owner', 'billing', 'usage', month] as const,
  ledger: (month: Month) => ['owner', 'billing', 'ledger', month] as const,
  recharges: ['owner', 'billing', 'recharges'] as const,
  recharge: (id: string) => ['owner', 'billing', 'recharges', id] as const,
}

export const RECHARGE_POLL_MS = 3_000
/** Razorpay confirms within moments of paying; after this, stop asking and say so. */
export const RECHARGE_POLL_FOR_MS = 5 * 60_000

/** Still waiting on Razorpay: started, or its page is open to pay. */
export function isOpen(recharge: Pick<Recharge, 'status'>): boolean {
  return recharge.status === 'pending' || recharge.status === 'created'
}

export function useSummary(month: Month) {
  return useQuery({
    queryKey: billingKeys.summary(month),
    queryFn: ({ signal }) => api.get('/billing/summary', { query: { month }, signal }),
  })
}

export function useRecharges() {
  return useQuery({
    queryKey: billingKeys.recharges,
    queryFn: ({ signal }) => api.get('/billing/recharges', { signal }),
  })
}

export function useRecharge(id: string, polling: boolean) {
  return useQuery({
    queryKey: billingKeys.recharge(id),
    queryFn: ({ signal }) =>
      api.get('/billing/recharges/{recharge_id}', { path: { recharge_id: id }, signal }),
    refetchInterval: (query) =>
      polling && query.state.data && isOpen(query.state.data) ? RECHARGE_POLL_MS : false,
  })
}
