import type { Business } from '../../api/types.ts'
import { type AdminPermission } from '../../lib/permissions.ts'

export const REASON_MAX = 500

export type Action = 'submit' | 'approve' | 'send-back' | 'suspend' | 'reactivate'

type ActionSpec = {
  permission: AdminPermission
  from: Business['status']
  label: string
  title: (name: string) => string
  description: string
  done: (name: string) => string
  tone: 'primary' | 'danger'
  /** A required note or reason, stored with the change and shown on the business. */
  reason?: { field: 'note' | 'reason'; label: string; hint: string }
}

export const ACTIONS: Record<Action, ActionSpec> = {
  submit: {
    permission: 'admin:business:write',
    from: 'draft',
    label: 'Submit for review',
    title: (n) => `Submit ${n} for review?`,
    description:
      'A reviewer checks it before it can call anyone. Its legal name and category can no longer be changed.',
    done: (n) => `${n} submitted for review`,
    tone: 'primary',
  },
  approve: {
    permission: 'admin:business:approve',
    from: 'pending_review',
    label: 'Approve',
    title: (n) => `Approve ${n}?`,
    description: 'It becomes active: its agent may call the leads it receives, within its limits.',
    done: (n) => `${n} approved`,
    tone: 'primary',
  },
  'send-back': {
    permission: 'admin:business:approve',
    from: 'pending_review',
    label: 'Send back',
    title: (n) => `Send ${n} back?`,
    description: 'It returns to draft so it can be corrected and submitted again.',
    done: (n) => `${n} sent back`,
    tone: 'primary',
    reason: { field: 'note', label: 'What needs fixing', hint: 'Shown on the business.' },
  },
  suspend: {
    permission: 'admin:business:suspend',
    from: 'active',
    label: 'Suspend',
    title: (n) => `Suspend ${n}?`,
    description:
      'New calls stop at once; a call already running finishes. Queued leads wait. You can reactivate it later.',
    done: (n) => `${n} suspended`,
    tone: 'danger',
    reason: { field: 'reason', label: 'Reason', hint: 'Recorded in the audit log.' },
  },
  reactivate: {
    permission: 'admin:business:suspend',
    from: 'suspended',
    label: 'Reactivate',
    title: (n) => `Reactivate ${n}?`,
    description: 'It becomes active again and may call its leads. Readiness is checked again.',
    done: (n) => `${n} reactivated`,
    tone: 'primary',
  },
}
