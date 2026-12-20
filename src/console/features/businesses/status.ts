// One place that says how each business status reads and looks (admin-console-ui §2.2).
import type { BadgeTone } from '../../components/ui'
import type { BusinessStatus } from '../../api/types'

export const BUSINESS_STATUSES: readonly BusinessStatus[] = [
  'draft',
  'pending_review',
  'active',
  'suspended',
]

export const STATUS_LABELS: Record<BusinessStatus, string> = {
  draft: 'Draft',
  pending_review: 'In review',
  active: 'Active',
  suspended: 'Suspended',
}

export const STATUS_TONES: Record<BusinessStatus, BadgeTone> = {
  draft: 'neutral',
  pending_review: 'info',
  active: 'success',
  suspended: 'warning',
}

export function isBusinessStatus(value: string | null): value is BusinessStatus {
  return value !== null && (BUSINESS_STATUSES as readonly string[]).includes(value)
}
