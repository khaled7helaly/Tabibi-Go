/**
 * src/features/dashboard/services/notifications.ts
 * ------------------------------------------------------------------
 * Notifications shown in the shell's bell menu.
 *
 * The backend exposes no notifications endpoint yet, so this is a TYPED MOCK
 * keyed off the real module vocabulary and routes. Replace it with the real
 * endpoint when it exists — the shape below is what the UI consumes.
 *
 * // TODO: replace with real API
 */

import { ROUTES } from '@/routes/paths'

export type NotificationTone = 'info' | 'warning' | 'success'

export interface ConsoleNotification {
  id: string
  title: string
  description: string
  href: string
  createdAt: string
  tone: NotificationTone
  unread: boolean
}

// TODO: replace with real API
export const CONSOLE_NOTIFICATIONS: ConsoleNotification[] = [
  {
    id: 'notif-provider-queue',
    title: 'Provider applications awaiting review',
    description: 'Pending submissions are visible in the Providers queue.',
    href: ROUTES.providers,
    createdAt: new Date().toISOString(),
    tone: 'warning',
    unread: true,
  },
  {
    id: 'notif-patient-verifications',
    title: 'Patient verifications in review',
    description: 'Identity documents are waiting for a decision.',
    href: ROUTES.patients,
    createdAt: new Date().toISOString(),
    tone: 'info',
    unread: true,
  },
]

/** TODO: replace with real API */
export function getUnreadNotificationCount(): number {
  return CONSOLE_NOTIFICATIONS.filter((notification) => notification.unread).length
}
