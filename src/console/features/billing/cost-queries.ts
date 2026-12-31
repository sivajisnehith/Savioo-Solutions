import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client.ts'
import type { Month } from '../../lib/billing.ts'
import { billingKeys } from './queries.ts'

export const costKeys = {
  // Under billing: a new cost changes the profit of every month.
  profit: (month: Month) => [...billingKeys.all, 'profit', month] as const,
  costs: [...billingKeys.all, 'provider-costs'] as const,
}

export function useProfit(month: Month) {
  return useQuery({
    queryKey: costKeys.profit(month),
    queryFn: ({ signal }) => api.get('/admin/profit', { query: { month }, signal }),
    placeholderData: (previous) => previous,
  })
}

export function useProviderCosts() {
  return useQuery({
    queryKey: costKeys.costs,
    queryFn: ({ signal }) => api.get('/admin/provider-costs', { signal }),
  })
}

export function profitCsvHref(month: Month): string {
  return `/api/v1/admin/profit.csv?month=${encodeURIComponent(month)}`
}
