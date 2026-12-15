// Staff billing reads in the query cache. A business's billing lives under that business's
// keys, so a correction refreshes its summary, ledger and the all-businesses month at once.
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { Month } from '../../lib/billing'

export const BILLING_PAGE_SIZE = 50

export const billingKeys = {
  all: ['billing'] as const,
  month: (month: Month) => ['billing', 'month', month] as const,
  business: (id: string) => ['billing', 'business', id] as const,
  summary: (id: string, month: Month) => ['billing', 'business', id, 'summary', month] as const,
  ledger: (id: string, month: Month) => ['billing', 'business', id, 'ledger', month] as const,
  usage: (id: string, month: Month) => ['billing', 'business', id, 'usage', month] as const,
}

export function useAllBusinesses(month: Month) {
  return useQuery({
    queryKey: billingKeys.month(month),
    queryFn: ({ signal }) => api.get('/admin/billing', { query: { month }, signal }),
    placeholderData: (previous) => previous,
  })
}

export function useBusinessSummary(id: string, month: Month) {
  return useQuery({
    queryKey: billingKeys.summary(id, month),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}/billing/summary', {
        path: { business_id: id },
        query: { month },
        signal,
      }),
  })
}

/** The CSV export: a plain link, so the browser downloads it with the staff session. */
export function csvHref(month: Month): string {
  return `/api/v1/admin/billing.csv?month=${encodeURIComponent(month)}`
}
