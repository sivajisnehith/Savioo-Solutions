import type { Me } from '../api/types'

/** The business this owner session works for (the API decides; this only names it). */
export function activeBusiness(me: Me) {
  return me.businesses.find((b) => b.id === me.active_business_id) ?? null
}
