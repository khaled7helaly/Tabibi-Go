/**
 * src/pages/balance/LedgerPage.tsx
 * ------------------------------------------------------------------
 * GET /balance/ledger — the append-only record of every balance change,
 * newest first. Filters: entry type and a created range (from inclusive, to
 * exclusive). The browser sends the local date-times with their timezone, as
 * the API requires.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BalanceTabs } from '@/components/balance/BalanceTabs'
import { LedgerTypeBadge } from '@/components/balance/balance-badges'
import { FilterTabs, LoadErrorCard, Pager } from '@/components/data/list-helpers'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { LEDGER_TYPES, useGetLedgerEntriesQuery, type LedgerType } from '@/features/balance/balanceApi'
import { formatDateTime, formatPiastres, formatSignedPiastres } from '@/lib/format'

const PAGE_SIZE = 20

const TYPE_TABS = [
  { value: 'all', labelKey: 'balance.allTypes' },
  ...LEDGER_TYPES.map((type) => ({ value: type, labelKey: `balance.ledgerType.${type}` })),
]

// datetime-local (no timezone, browser local) -> ISO with timezone, or ''
const toIso = (value: string): string => (value ? new Date(value).toISOString() : '')

export function LedgerPage() {
  const { t } = useTranslation()
  const [type, setType] = useState<LedgerType | 'all'>('all')
  const [fromInput, setFromInput] = useState('')
  const [toInput, setToInput] = useState('')
  const [range, setRange] = useState({ from: '', to: '' })
  const [page, setPage] = useState(1)

  const { data, isLoading, isError, refetch } = useGetLedgerEntriesQuery({
    type,
    from: range.from,
    to: range.to,
    page,
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('balance.ledgerTitle')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('balance.ledgerDescription')}</p>
      </div>

      <BalanceTabs active="ledger" />

      <FilterTabs
        tabs={TYPE_TABS}
        value={type}
        onChange={(value) => {
          setType(value as LedgerType | 'all')
          setPage(1)
        }}
        label={t('balance.typeLabel')}
      />

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          setRange({ from: toIso(fromInput), to: toIso(toInput) })
          setPage(1)
        }}
      >
        <div className="space-y-1">
          <Label htmlFor="ledger-from" className="text-xs">
            {t('balance.fromLabel')}
          </Label>
          <Input
            id="ledger-from"
            type="datetime-local"
            dir="ltr"
            value={fromInput}
            onChange={(event) => setFromInput(event.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="ledger-to" className="text-xs">
            {t('balance.toLabel')}
          </Label>
          <Input
            id="ledger-to"
            type="datetime-local"
            dir="ltr"
            value={toInput}
            onChange={(event) => setToInput(event.target.value)}
          />
        </div>
        <button type="submit" className="hidden" aria-hidden="true" />
        <p className="text-xs text-muted-foreground">{t('balance.rangeHint')}</p>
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
                  <TableHead>{t('balance.colDate')}</TableHead>
                  <TableHead>{t('balance.colProvider')}</TableHead>
                  <TableHead>{t('balance.colType')}</TableHead>
                  <TableHead className="text-end">{t('balance.colAmount')}</TableHead>
                  <TableHead className="text-end">{t('balance.colBalanceAfter')}</TableHead>
                  <TableHead>{t('balance.colReason')}</TableHead>
                  <TableHead>{t('balance.colBy')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      {t('balance.emptyEntries')}
                    </TableCell>
                  </TableRow>
                )}
                {data.items.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(entry.createdAt)}
                    </TableCell>
                    <TableCell className="font-medium">{entry.provider.fullName ?? '—'}</TableCell>
                    <TableCell>
                      <LedgerTypeBadge type={entry.type} />
                    </TableCell>
                    <TableCell className="text-end font-medium" dir="ltr">
                      {formatSignedPiastres(entry.amount)}
                    </TableCell>
                    <TableCell className="text-end text-muted-foreground" dir="ltr">
                      {formatPiastres(entry.balanceAfter)}
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-muted-foreground">
                      {entry.reason ?? entry.reference ?? '—'}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {entry.createdBy?.name ?? t('balance.system')}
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
