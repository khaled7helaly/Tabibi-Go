/**
 * src/pages/balance/ReconciliationPage.tsx
 * ------------------------------------------------------------------
 * GET /balance/reconciliation — owner/super-admin only. Every balance must
 * equal the sum of its ledger entries; this shows the check result and, when
 * they disagree, the mismatching providers (at most 100).
 */

import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useVtNavigate } from '@/lib/useVtNavigate'

import { BalanceTabs } from '@/components/balance/BalanceTabs'
import { LoadErrorCard } from '@/components/data/list-helpers'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useGetReconciliationQuery } from '@/features/balance/balanceApi'
import { formatNumber, formatPiastres, formatSignedPiastres } from '@/lib/format'

export function ReconciliationPage() {
  const navigate = useVtNavigate()
  const { t } = useTranslation()
  const { data, isLoading, isError, refetch } = useGetReconciliationQuery()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('balance.reconciliationTitle')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('balance.reconciliationDescription')}</p>
      </div>

      <BalanceTabs active="reconciliation" />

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
            <CardContent className="p-6">
              <p className="text-sm">
                {data.ok
                  ? t('balance.reconciliationOk', { count: formatNumber(data.checkedProviders) })
                  : t('balance.reconciliationMismatch', {
                      count: formatNumber(data.mismatchCount),
                      checked: formatNumber(data.checkedProviders),
                    })}
              </p>
            </CardContent>
          </Card>

          {!data.ok && (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('balance.colProvider')}</TableHead>
                    <TableHead className="text-end">{t('balance.colBalance')}</TableHead>
                    <TableHead className="text-end">{t('balance.colLedgerSum')}</TableHead>
                    <TableHead className="text-end">{t('balance.colDifference')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.mismatches.map((row) => (
                    <TableRow key={row.providerId}>
                      <TableCell className="font-medium">
                        <Link to={`/balance/providers/${row.providerId}`} className="underline underline-offset-2" onClick={(e) => { e.preventDefault(); navigate(`/balance/providers/${row.providerId}`) }}>
                          {row.fullName ?? row.providerId}
                        </Link>
                      </TableCell>
                      <TableCell className="text-end" dir="ltr">
                        {row.balance === null ? '—' : formatPiastres(row.balance)}
                      </TableCell>
                      <TableCell className="text-end" dir="ltr">
                        {formatPiastres(row.ledgerSum)}
                      </TableCell>
                      <TableCell className="text-end text-destructive" dir="ltr">
                        {formatSignedPiastres(row.difference)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
