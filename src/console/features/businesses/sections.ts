// The parts of a business, in onboarding order. While a business is a draft the same
// pages work as a wizard: "Save and continue" goes to the next part, and the readiness
// check beside each tab shows what is done, so an admin can leave and pick up later.
import type { AdminPermission } from '../../lib/permissions.ts'

export type SectionPath =
  | ''
  | 'profile'
  | 'agent'
  | 'knowledge'
  | 'test'
  | 'telephony'
  | 'rate-plan'
  | 'owner'
  | 'billing'
  | 'audit'

export type Section = {
  path: SectionPath
  label: string
  /** The readiness check this part completes. */
  check?: string
  /** Shown only to staff who have it (the API refuses the others anyway). */
  permission?: AdminPermission
}

export const SECTIONS: readonly Section[] = [
  { path: '', label: 'Overview' },
  { path: 'profile', label: 'Profile', check: 'profile_complete' },
  { path: 'agent', label: 'Agent', check: 'agent_published' },
  { path: 'knowledge', label: 'Knowledge', check: 'knowledge_published' },
  { path: 'test', label: 'Test the agent', permission: 'admin:business:write' },
  { path: 'telephony', label: 'Telephony and limits', check: 'caller_id_assigned' },
  { path: 'rate-plan', label: 'Rate plan', check: 'rate_plan_assigned' },
  { path: 'owner', label: 'Owner', check: 'owner_present' },
  { path: 'billing', label: 'Billing' },
  { path: 'audit', label: 'Audit' },
]

const WIZARD: readonly SectionPath[] = [
  'profile',
  'agent',
  'knowledge',
  'telephony',
  'rate-plan',
  'owner',
  '',
]

/** Where "Save and continue" goes from this part; the overview (with Submit) at the end. */
export function nextSection(path: SectionPath): SectionPath {
  const i = WIZARD.indexOf(path)
  return i === -1 ? '' : (WIZARD[i + 1] ?? '')
}

export function sectionHref(businessId: string, path: SectionPath): string {
  return path ? `/businesses/${businessId}/${path}` : `/businesses/${businessId}`
}

/** Where to fix a failed readiness check. */
export function sectionForCheck(key: string): Section | undefined {
  return SECTIONS.find((s) => s.check === key)
}
