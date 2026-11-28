/**
 * src/components/data/list-helpers.tsx
 * ------------------------------------------------------------------
 * Small building blocks shared by the server-paginated list pages: status badges,
 * filter tabs, a pager, and the load-error card. Every list page talks to the API
 * with page/limit (server side); nothing filters a full list in the browser.
 */

import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

// ------------------------------------------------------------------
// Status badge (identity / verification statuses share the same palette)
// ------------------------------------------------------------------

type Status = 'none' | 'pending' | 'verified' | 'rejected'

const STATUS_VARIANT: Record<Status, 'secondary' | 'destructive' | 'outline'> = {
  pending: 'outline',
  verified: 'secondary',
  rejected: 'destructive',
  none: 'outline',
}

const STATUS_CLASS: Record<Status, string> = {
  pending: 'border-amber-500/50 text-amber-800 dark:text-amber-400',
  verified: 'bg-green-600/10 text-green-800 dark:text-green-400',
  rejected: '',
  none: 'text-muted-foreground',
}

export function StatusBadge({ status }: { status: Status }) {
  const { t } = useTranslation()
  return (
    <Badge variant={STATUS_VARIANT[status]} className={cn(STATUS_CLASS[status])}>
      {t(`status.${status}`)}
    </Badge>
  )
}

// ------------------------------------------------------------------
// Filter tabs (one per allowed filter value)
// ------------------------------------------------------------------

export interface FilterTab {
  value: string
  labelKey: string
}

export function FilterTabs({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: FilterTab[]
  value: string
  onChange: (value: string) => void
  label: string
}) {
  const { t } = useTranslation()
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {tabs.map((tab) => {
        const active = tab.value === value
        return (
          <button
            key={tab.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              'inline-flex items-center justify-center rounded-full px-4 py-1.5 text-[12px] font-bold leading-5 tracking-[1.2px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              active
                ? 'bg-[#55E6AE] text-[#072027] hover:bg-[#55E6AE] hover:text-[#072027]'
                : 'bg-[#D7ECEF] text-[#123F46] hover:bg-[#A8CDD2] hover:text-[#123F46] dark:bg-[#10353C] dark:text-[#D7ECEF] dark:hover:bg-[#123F46] dark:hover:text-white',
            )}
          >
            {t(tab.labelKey)}
          </button>
        )
      })}
    </div>
  )
}

// ------------------------------------------------------------------
// Pager (server-side: the parent changes ?page= and refetches)
// ------------------------------------------------------------------

export function Pager({
  page,
  limit,
  total,
  onPage,
}: {
  page: number
  limit: number
  total: number
  onPage: (page: number) => void
}) {
  const { t } = useTranslation()
  const safeTotal = Number.isFinite(total) ? total : 0
  const pages = Math.max(1, Math.ceil(safeTotal / limit))
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-sm text-muted-foreground">
        {t('pagination.pageOf', { page: formatNumber(page), pages: formatNumber(pages), total: formatNumber(total) })}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          {t('pagination.previous')}
        </Button>
        <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          {t('pagination.next')}
        </Button>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------
// Load error
// ------------------------------------------------------------------

export function LoadErrorCard({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-4 p-6">
        <p className="text-sm text-muted-foreground">{t('common.loadError')}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t('common.tryAgain')}
        </Button>
      </CardContent>
    </Card>
  )
}
