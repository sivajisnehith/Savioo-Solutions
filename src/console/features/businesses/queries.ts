import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { BusinessStatus } from '../../api/types'

export const BUSINESS_PAGE_SIZE = 50

export const businessKeys = {
  all: ['businesses'] as const,
  list: (status: BusinessStatus | null, q: string | null, cursor: string | null) =>
    ['businesses', 'list', { status, q, cursor }] as const,
  detail: (id: string) => ['businesses', 'detail', id] as const,
  /** Everything that belongs to one business (readiness, owner, plan, versions…). */
  of: (id: string) => ['businesses', 'of', id] as const,
  readiness: (id: string) => ['businesses', 'of', id, 'readiness'] as const,
  owner: (id: string) => ['businesses', 'of', id, 'owner'] as const,
  ratePlan: (id: string) => ['businesses', 'of', id, 'rate-plan'] as const,
  callerIds: ['caller-ids'] as const,
  ratePlans: ['rate-plans'] as const,
}

export function useBusiness(id: string) {
  return useQuery({
    queryKey: businessKeys.detail(id),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}', { path: { business_id: id }, signal }),
  })
}

export function useReadiness(id: string) {
  return useQuery({
    queryKey: businessKeys.readiness(id),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}/readiness', { path: { business_id: id }, signal }),
  })
}
