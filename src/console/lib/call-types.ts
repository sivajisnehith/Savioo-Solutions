import type { CallType } from '../api/types'

/** What a business's calls are for: decides what their summaries look for. */
export const CALL_TYPE_LABEL: Record<CallType, string> = {
  enquiry: 'Following up enquiries',
  promotion: 'Telling about an offer',
  service: 'Service and support',
  booking: 'Bookings and reminders',
}

export const CALL_TYPES = Object.keys(CALL_TYPE_LABEL) as CallType[]
