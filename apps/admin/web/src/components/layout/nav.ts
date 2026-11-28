/**
 * src/components/layout/nav.ts
 * ------------------------------------------------------------------
 * The sidebar navigation registry. Every item maps to one API area:
 * - `permission`: shown only when the staff has that permission (owner always does),
 * - `roles`: shown only for those roles,
 * - neither: shown to every signed-in staff.
 * This mirrors the backend guards (middlewares/authorize.js): the route guard in
 * App.tsx repeats the same rule so a hidden link is never the only protection.
 */

import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  CalendarCheck,
  CreditCard,
  FileCheck2,
  KeyRound,
  LayoutDashboard,
  List,
  MessagesSquare,
  Percent,
  ScrollText,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react'

import type { StaffRole } from '@/types/auth'

export interface NavItem {
  to: string
  /** Translation key under `nav.*` (i18n/en.ts + i18n/ar.ts). */
  labelKey: string
  icon: LucideIcon
  permission?: string
  roles?: StaffRole[]
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
  { to: '/provider-applications', labelKey: 'providerApplications', icon: FileCheck2, permission: 'providers' },
  { to: '/patients', labelKey: 'patients', icon: Users, permission: 'patients' },
  { to: '/patient-verifications', labelKey: 'patientVerifications', icon: UserCheck, permission: 'patients' },
  { to: '/professions', labelKey: 'professions', icon: Stethoscope },
  { to: '/service-catalog', labelKey: 'serviceCatalog', icon: List, permission: 'services' },
  { to: '/service-accesses', labelKey: 'serviceAccesses', icon: KeyRound, permission: 'services' },
  { to: '/service-cards', labelKey: 'serviceCards', icon: CreditCard, permission: 'services' },
  { to: '/balance', labelKey: 'balance', icon: Wallet, permission: 'balance' },
  { to: '/commission', labelKey: 'commission', icon: Percent, permission: 'commission' },
  { to: '/bookings', labelKey: 'bookings', icon: CalendarCheck, permission: 'bookings' },
  { to: '/reports', labelKey: 'reports', icon: BarChart3, permission: 'reports' },
  { to: '/staff', labelKey: 'staff', icon: ShieldCheck, roles: ['owner', 'super-admin'] },
  { to: '/audit-logs', labelKey: 'auditLogs', icon: ScrollText, roles: ['owner'] },
  // Demo preview (p30): mock staff chat, no backend API yet. No permission/roles:
  // visible to every signed-in staff so anyone can look at the demo screen.
  { to: '/staff-chat', labelKey: 'staffChat', icon: MessagesSquare },
]
