/**
 * src/components/services/service-badges.tsx
 * ------------------------------------------------------------------
 * Badges for the Services area: the access state machine (constants/schema.js
 * ACCESS_STATUSES), the catalog active switch, and the card statuses
 * (SERVICE_STATUSES). Labels come from the accessStatus / serviceCards keys.
 */

import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import type { AccessStatus, CardStatus } from '@/features/services/servicesApi'
import { cn } from '@/lib/utils'

const GREEN = 'bg-green-600/10 text-green-800 dark:text-green-400'
const AMBER = 'border-amber-500/50 text-amber-800 dark:text-amber-400'
const BLUE = 'bg-blue-600/10 text-blue-800 dark:text-blue-400'

export function AccessStatusBadge({ status }: { status: AccessStatus }) {
  const { t } = useTranslation()
  const cls =
    status === 'approved'
      ? GREEN
      : status === 'in_assessment'
        ? BLUE
        : status === 'rejected'
          ? ''
          : status === 'revoked'
            ? 'text-muted-foreground'
            : AMBER
  const variant =
    status === 'rejected' ? 'destructive' : status === 'approved' || status === 'in_assessment' ? 'secondary' : 'outline'
  return (
    <Badge variant={variant} className={cn(cls)}>
      {t(`accessStatus.${status}`)}
    </Badge>
  )
}

export function ActiveBadge({ active }: { active: boolean }) {
  const { t } = useTranslation()
  return (
    <Badge variant={active ? 'secondary' : 'outline'} className={cn(active ? GREEN : 'text-muted-foreground')}>
      {active ? t('catalog.active') : t('catalog.inactive')}
    </Badge>
  )
}

export function CardStatusBadge({ status }: { status: CardStatus }) {
  const { t } = useTranslation()
  const cls = status === 'published' ? GREEN : status === 'draft' ? AMBER : 'text-muted-foreground'
  return (
    <Badge variant={status === 'published' ? 'secondary' : 'outline'} className={cn(cls)}>
      {t(`serviceCards.status.${status}`)}
    </Badge>
  )
}
