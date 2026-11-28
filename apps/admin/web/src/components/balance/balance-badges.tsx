/**
 * src/components/balance/balance-badges.tsx
 * ------------------------------------------------------------------
 * Badges of the money section: the top-up status (pending / recorded /
 * rejected) and the ledger entry type (welcome_credit / top_up / commission /
 * adjustment). Labels come from i18n.
 */

import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import type { LedgerType, TopupStatus } from '@/features/balance/balanceApi'
import { cn } from '@/lib/utils'

const TOPUP_VARIANT: Record<TopupStatus, 'secondary' | 'destructive' | 'outline'> = {
  pending: 'outline',
  recorded: 'secondary',
  rejected: 'destructive',
}

const TOPUP_CLASS: Record<TopupStatus, string> = {
  pending: 'border-amber-500/50 text-amber-800 dark:text-amber-400',
  recorded: 'bg-green-600/10 text-green-800 dark:text-green-400',
  rejected: '',
}

export function TopupStatusBadge({ status }: { status: TopupStatus }) {
  const { t } = useTranslation()
  return (
    <Badge variant={TOPUP_VARIANT[status]} className={cn(TOPUP_CLASS[status])}>
      {t(`balance.topupStatus.${status}`)}
    </Badge>
  )
}

const LEDGER_CLASS: Record<LedgerType, string> = {
  welcome_credit: 'bg-blue-600/10 text-blue-800 dark:text-blue-400',
  top_up: 'bg-green-600/10 text-green-800 dark:text-green-400',
  commission: 'border-amber-500/50 text-amber-800 dark:text-amber-400',
  adjustment: 'bg-purple-600/10 text-purple-800 dark:text-purple-400',
}

export function LedgerTypeBadge({ type }: { type: LedgerType }) {
  const { t } = useTranslation()
  return (
    <Badge variant={type === 'commission' ? 'outline' : 'secondary'} className={cn(LEDGER_CLASS[type])}>
      {t(`balance.ledgerType.${type}`)}
    </Badge>
  )
}
