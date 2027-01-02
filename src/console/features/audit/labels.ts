// Words for audit entries. Keyed by the contract's AuditAction union: a new action in
// the backend fails the type check here until it has a label.
import type { components } from '../../api/schema'

export type AuditAction = components['schemas']['AuditAction']

export const ACTION_LABELS: Record<AuditAction, string> = {
  'auth.login': 'Logged in',
  'auth.logout': 'Logged out',
  'auth.lockout': 'Locked out after failed logins',
  'staff.create': 'Created a staff user',
  'staff.setup_complete': 'Finished account setup',
  'staff.reset_requested': 'Asked for a password reset email',
  'staff.password_reset': 'Chose a new password from an email link',
  'owner.link_issued': 'Made an owner setup link',
  'owner.setup_complete': 'Owner set a password',
  'owner.google_linked': 'Owner linked a Google account',
  'owner.reset_requested': 'Owner asked for a password reset email',
  'owner.password_changed': 'Owner changed their password',
  'system.calling_set': 'Switched calling on or off',
  'contact_list.created': 'Uploaded a contact list',
  'contact_list.deleted': 'Deleted a contact list',
  'campaign.started': 'Started calling a list',
  'campaign.paused': 'Paused calling a list',
  'campaign.resumed': 'Resumed calling a list',
  'campaign.cancelled': 'Stopped calling a list',
  'system.call_queue_set': 'Switched the call queue on or off',
  'system.test_hours_set': 'Changed the test hours',
  'staff.access_reset': 'Reset staff access',
  'business.create': 'Created a business',
  'business.update': 'Edited a business',
  'business.owner_set': 'Set the business owner',
  'business.submit': 'Submitted a business for review',
  'business.approve': 'Approved a business',
  'business.send_back': 'Sent a business back',
  'business.suspend': 'Suspended a business',
  'business.reactivate': 'Reactivated a business',
  'caller_id.sync': 'Updated a caller ID',
  'agent_profile.create': 'Started an agent profile draft',
  'agent_profile.update': 'Edited an agent profile draft',
  'agent_profile.publish': 'Published an agent profile',
  'agent_profile.voice_set': "Chose the agent's voice",
  'knowledge.create': 'Started a knowledge draft',
  'knowledge.update': 'Edited a knowledge draft',
  'knowledge.publish': 'Published knowledge',
  'knowledge.import_start': 'Started a website import',
  'knowledge.import_finish': 'A website import finished',
  'billing.rate_plan_assign': 'Changed the rate plan',
  'billing.rate_plan_created': 'Created a rate plan',
  'billing.price_set': 'Changed a call price',
  'billing.provider_cost_added': 'Added a provider cost',
  'billing.adjustment_added': 'Corrected a balance',
  'billing.recharge_started': 'Started a recharge',
  'billing.recharge_paid': 'Recharge paid',
}

export const AUDIT_ACTIONS = Object.keys(ACTION_LABELS) as AuditAction[]

export function isAuditAction(value: string | null): value is AuditAction {
  return value !== null && value in ACTION_LABELS
}

export function actionLabel(action: string): string {
  return isAuditAction(action) ? ACTION_LABELS[action] : action
}

const ACTOR_TYPES: Record<string, string> = { staff: 'Staff', owner: 'Owner', system: 'System' }

export function actorTypeLabel(type: string): string {
  return ACTOR_TYPES[type] ?? type
}
