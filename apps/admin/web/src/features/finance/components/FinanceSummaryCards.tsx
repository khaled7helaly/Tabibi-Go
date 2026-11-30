/**
 * src/features/finance/components/FinanceSummaryCards.tsx
 * ------------------------------------------------------------------
 * Summary cards for finance dashboard showing key financial metrics.
 */

import * as React from 'react'
import { CreditCard, TrendingUp, ArrowUpDown, AlertTriangle, DollarSign } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatPiastres } from '@/lib/format'
import { cn } from '@/lib/utils'

interface FinanceSummaryCardsProps {
  providersCount: number
  totalBalance: number
  pendingTopupsCount: number
  pendingTopupsAmount: number
  providersZeroOrNegative: number
  commissionPercent: number
}

const SummaryCard = React.memo(function SummaryCard({
  icon: Icon,
  title,
  value,
  subtitle,
  variant = 'default',
  trend,
  loading = false,
}: {
  icon: React.ElementType
  title: string
  value: string | number
  subtitle: string
  variant?: 'default' | 'success' | 'warning' | 'destructive' | 'info'
  trend?: { value: number; label: string }
  loading?: boolean
}) {
  const valueClass = cn(
    'text-2xl font-bold',
    variant === 'success' && 'text-green-600 dark:text-green-400',
    variant === 'destructive' && 'text-red-600 dark:text-red-400',
    variant === 'warning' && 'text-yellow-600 dark:text-yellow-400'
  )

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium"><Icon className="h-4 w-4 text-muted-foreground" /></CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-8 w-32 animate-pulse bg-muted rounded" />
          <div className="h-4 w-24 animate-pulse bg-muted rounded mt-2" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Icon className="h-4 w-4 text-muted-foreground" />
          {title}
        </CardTitle>
        {trend && (
          <Badge variant={trend.value >= 0 ? 'success' : 'destructive'} className="text-xs">
            {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)} {trend.label}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <div className={valueClass}>
          {typeof value === 'number' ? value.toLocaleString('en-US') : value}
        </div>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </CardContent>
    </Card>
  )
})

export function FinanceSummaryCards({
  providersCount,
  totalBalance,
  pendingTopupsCount,
  pendingTopupsAmount,
  providersZeroOrNegative,
  commissionPercent,
}: FinanceSummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <SummaryCard
        icon={CreditCard}
        title="Total Balance"
        value={formatPiastres(totalBalance)}
        subtitle={`${providersCount} providers`}
        variant={totalBalance >= 0 ? 'success' : 'destructive'}
      />
      <SummaryCard
        icon={ArrowUpDown}
        title="Pending Top-ups"
        value={formatPiastres(pendingTopupsAmount)}
        subtitle={`${pendingTopupsCount} awaiting review`}
        variant={pendingTopupsCount > 0 ? 'warning' : 'default'}
      />
      <SummaryCard
        icon={AlertTriangle}
        title="Zero/Negative Balance"
        value={providersZeroOrNegative}
        subtitle="Providers need attention"
        variant={providersZeroOrNegative > 0 ? 'destructive' : 'success'}
      />
      <SummaryCard
        icon={TrendingUp}
        title="Commission Rate"
        value={`${commissionPercent}%`}
        subtitle="Platform commission"
        variant="default"
      />
      <SummaryCard
        icon={DollarSign}
        title="Total Providers"
        value={providersCount}
        subtitle="Active providers"
        variant="default"
      />
      <SummaryCard
        icon={CreditCard}
        title="Avg Balance"
        value={providersCount > 0 ? formatPiastres(Math.round(totalBalance / providersCount)) : '0.00 EGP'}
        subtitle="Per provider"
        variant="default"
      />
    </div>
  )
}