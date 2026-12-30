// Call prices of one business, or of a rate plan (every business on it without its own).
import { useQuery } from '@tanstack/react-query'
import { api, idempotent } from '../../api/client.ts'
import type { NewPriceBody, PriceEffect, PriceList, PriceVersion } from '../../api/types.ts'

export type PriceTarget = {
  readonly kind: 'business' | 'plan'
  readonly id: string
  readonly name: string
}

export const priceKeys = {
  all: ['prices'] as const,
  list: (target: PriceTarget) => ['prices', target.kind, target.id] as const,
  effect: (target: PriceTarget, paise: number | null) =>
    ['prices', target.kind, target.id, 'effect', paise] as const,
}

function getPrices(target: PriceTarget, signal: AbortSignal): Promise<PriceList> {
  return target.kind === 'business'
    ? api.get('/admin/businesses/{business_id}/prices', {
        path: { business_id: target.id },
        signal,
      })
    : api.get('/admin/rate-plans/{rate_plan_id}/prices', {
        path: { rate_plan_id: target.id },
        signal,
      })
}

export function usePrices(target: PriceTarget) {
  return useQuery({
    queryKey: priceKeys.list(target),
    queryFn: ({ signal }) => getPrices(target, signal),
  })
}

/** `paise` null: the business goes back to its plan's price. */
export function previewPrice(target: PriceTarget, paise: number | null): Promise<PriceEffect> {
  return target.kind === 'business'
    ? api.post(
        '/admin/businesses/{business_id}/prices/preview',
        { rate_paise_per_minute: paise },
        { path: { business_id: target.id } },
      )
    : api.post(
        '/admin/rate-plans/{rate_plan_id}/prices/preview',
        { rate_paise_per_minute: paise ?? 0 },
        { path: { rate_plan_id: target.id } },
      )
}

export function savePrice(
  target: PriceTarget,
  body: NewPriceBody,
  key: string,
): Promise<PriceVersion> {
  const headers = idempotent(key)
  if (target.kind === 'business') {
    return api.post('/admin/businesses/{business_id}/prices', body, {
      path: { business_id: target.id },
      headers,
    })
  }
  const paise = body.rate_paise_per_minute
  if (paise === null) return Promise.reject(new Error('A rate plan always has a price.'))
  return api.post(
    '/admin/rate-plans/{rate_plan_id}/prices',
    { ...body, rate_paise_per_minute: paise },
    { path: { rate_plan_id: target.id }, headers },
  )
}
