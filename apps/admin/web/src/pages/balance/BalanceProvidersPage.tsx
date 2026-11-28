/**
 * src/pages/balance/BalanceProvidersPage.tsx
 * ------------------------------------------------------------------
 * GET /balance/providers — every provider with a balance, lowest balance
 * first, filtered by state (all / zero or negative / positive) and a name
 * search. A row opens the provider's balance detail.
 */

import { useState } from 'react'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'

import { BalanceTabs } from '@/components/balance/BalanceTabs'
import { FilterTabs, LoadErrorCard, Pager } from '@/components/data/list-helpers'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useGetBalanceProvidersQuery, type BalanceState } from '@/features/balance/balanceApi'
import { cn } from '@/lib/utils'
import { formatPiastres, humanize } from '@/lib/format'

const PAGE_SIZE = 20

const professionName = (profession: { code: string; nameAr: string | null } | null, lang: string): string => {
  if (!profession) return '—'
  return lang === 'ar' && profession.nameAr ? profession.nameAr : humanize(profession.code)
}

const STATE_TABS = [
  { value: 'all', labelKey: 'balance.stateAll' },
  { value: 'zero_or_negative', labelKey: 'balance.stateZeroOrNegative' },
  { value: 'positive', labelKey: 'balance.statePositive' },
]

export function BalanceProvidersPage() {
  const { t, i18n } = useTranslation()
  const navigate = useVtNavigate()
  const [state, setState] = useState<BalanceState>('all')
  const [searchInput, setSearchInput] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading, isError, refetch } = useGetBalanceProvidersQuery({ state, q, page })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('balance.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('balance.description')}</p>
      </div>

      <BalanceTabs active="providers" />

      <FilterTabs
        tabs={STATE_TABS}
        value={state}
        onChange={(value) => {
          setState(value as BalanceState)
          setPage(1)
        }}
        label={t('balance.stateLabel')}
      />

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setQ(searchInput.trim())
          setPage(1)
        }}
      >
        <Input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder={t('balance.searchPlaceholder')}
          className="max-w-sm"
        />
        <Button type="submit" variant="outline">
          {t('common.search')}
        </Button>
      </form>

      {isError && <LoadErrorCard onRetry={() => void refetch()} />}

      {isLoading && (
        <Card aria-busy="true">
          <CardContent className="p-6">
            <div className="h-40 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      )}

      {data && (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('balance.colProvider')}</TableHead>
                  <TableHead>{t('balance.colProfession')}</TableHead>
                  <TableHead>{t('balance.colApproval')}</TableHead>
                  <TableHead className="text-end">{t('balance.colBalance')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      {t('balance.emptyProviders')}
                    </TableCell>
                  </TableRow>
                )}
                {data.items.map((row) => (
                  <TableRow
                    key={row.provider.id}
                    className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate(`/balance/providers/${row.provider.id}`)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/balance/providers/${row.provider.id}`) } }}
                  >
                    <TableCell className="font-medium">{row.provider.fullName ?? '—'}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {professionName(row.provider.profession, i18n.language)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.provider.isApproved ? t('common.yes') : t('common.no')}
                    </TableCell>
                    <TableCell
                      className={cn('text-end font-semibold', row.balance <= 0 && 'text-destructive')}
                      dir="ltr"
                    >
                      {formatPiastres(row.balance)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <Pager page={data.page} limit={PAGE_SIZE} total={data.total} onPage={setPage} />
        </>
      )}
    </div>
  )
}
