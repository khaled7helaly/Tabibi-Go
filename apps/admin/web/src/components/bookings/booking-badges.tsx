/**
 * src/components/bookings/booking-badges.tsx
 * ------------------------------------------------------------------
 * Badges of the bookings monitor: the booking status (8 states), the payment
 * status (unpaid / paid in cash) and the source (service card / request).
 * Labels come from i18n.
 */

import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import type { BookingSource, BookingStatus, PaymentStatus } from '@/features/bookings/bookingsApi'
import { cn } from '@/lib/utils'

const STATUS_VARIANT: Record<BookingStatus, 'secondary' | 'destructive' | 'outline'> = {
  pending_provider: 'outline',
  confirmed: 'secondary',
  upcoming: 'secondary',
  in_progress: 'secondary',
  completed: 'secondary',
  rated: 'secondary',
  provider_rejected: 'destructive',
  cancelled: 'outline',
}

const STATUS_CLASS: Record<BookingStatus, string> = {
  pending_provider: 'border-amber-500/50 text-amber-800 dark:text-amber-400',
  confirmed: 'bg-blue-600/10 text-blue-800 dark:text-blue-400',
  upcoming: 'bg-indigo-600/10 text-indigo-700 dark:text-indigo-400',
  in_progress: 'bg-purple-600/10 text-purple-800 dark:text-purple-400',
  completed: 'bg-green-600/10 text-green-800 dark:text-green-400',
  rated: 'bg-green-600/10 text-green-800 dark:text-green-400',
  provider_rejected: '',
  cancelled: 'text-muted-foreground',
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const { t } = useTranslation()
  return (
    <Badge variant={STATUS_VARIANT[status]} className={cn(STATUS_CLASS[status])}>
      {t(`bookings.status.${status}`)}
    </Badge>
  )
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const { t } = useTranslation()
  return (
    <Badge
      variant={status === 'paid_cash' ? 'secondary' : 'outline'}
      className={cn(
        status === 'paid_cash'
          ? 'bg-green-600/10 text-green-800 dark:text-green-400'
          : 'border-amber-500/50 text-amber-800 dark:text-amber-400'
      )}
    >
      {t(`bookings.payment.${status}`)}
    </Badge>
  )
}

export function BookingSourceBadge({ source }: { source: BookingSource }) {
  const { t } = useTranslation()
  return <Badge variant="outline">{t(`bookings.source.${source}`)}</Badge>
}
