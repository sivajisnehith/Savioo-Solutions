import type { ComponentType } from 'react'
import { Building2, PhoneCall, ReceiptIndianRupee, ScrollText, Settings2 } from 'lucide-react'
import type { AdminPermission } from '../lib/permissions'

type NavItem = {
  to: string
  label: string
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>
  permission: AdminPermission
}

/** Sidebar sections (plan F-4). Billing reads need business read access (as the API's);
 * changing balances and plans needs admin:billing:write, checked on the page. */
export const NAV_ITEMS: NavItem[] = [
  { to: '/businesses', label: 'Businesses', icon: Building2, permission: 'admin:business:read' },
  { to: '/calls', label: 'Calls', icon: PhoneCall, permission: 'admin:calls:read' },
  { to: '/billing', label: 'Billing', icon: ReceiptIndianRupee, permission: 'admin:business:read' },
  { to: '/audit', label: 'Audit log', icon: ScrollText, permission: 'admin:audit:read' },
  { to: '/system', label: 'System', icon: Settings2, permission: 'admin:system:flags' },
]
