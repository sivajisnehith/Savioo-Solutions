// The UI hides what a role can never do; the API still decides (it answers 403).
// Mirrors backend/src/vaani/modules/identity/permissions.py (admin side).
import type { Me } from '../api/types'

export type AdminPermission =
  | 'admin:business:read'
  | 'admin:calls:read'
  | 'admin:audit:read'
  | 'admin:business:write'
  | 'admin:config:publish'
  | 'admin:business:approve'
  | 'admin:business:suspend'
  | 'admin:billing:write'
  | 'admin:system:flags'

export function can(me: Pick<Me, 'permissions'>, permission: AdminPermission): boolean {
  return me.permissions.includes(permission)
}

const ROLE_LABELS: Record<string, string> = {
  platform_admin: 'Platform admin',
  support: 'Support',
}

export function roleLabel(role: string | null): string {
  return role ? (ROLE_LABELS[role] ?? role) : 'Staff'
}
