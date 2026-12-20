import { useOutletContext } from 'react-router'
import type { Business, Readiness } from '../../api/types'

/** What the business page gives each of its parts. */
export type BusinessContext = { business: Business; readiness: Readiness | undefined }

export function useBusinessContext(): BusinessContext {
  return useOutletContext<BusinessContext>()
}
