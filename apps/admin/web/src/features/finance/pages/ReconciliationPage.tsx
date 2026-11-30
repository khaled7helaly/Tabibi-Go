/**
 * src/features/finance/pages/ReconciliationPage.tsx
 * ------------------------------------------------------------------
 * Balance reconciliation page for owner/super-admin with CSV export.
 */

import { Download, RefreshCw, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { downloadCsv } from '@/lib/csv'
import { toast } from 'sonner'
import { ReconciliationView } from '../components/ReconciliationView'
import { useReconciliation } from '../hooks/useFinance'

export function ReconciliationPage() {
  const { reconciliation, canView, isFetching, refetch } = useReconciliation()

  const handleExportCsv = () => {
    if (!reconciliation) {
      toast.info('Reconciliation report is not loaded yet')
      return
    }
    const headers = [
      'Provider ID',
      'Full Name',
      'Stored Balance (EGP)',
      'Ledger Sum (EGP)',
      'Difference (EGP)',
      'Difference (Piastres)',
    ]
    const rows = reconciliation.mismatches.map((m) => [
      m.providerId,
      m.fullName ?? 'Unnamed Provider',
      m.balance !== null ? (m.balance / 100).toFixed(2) : 'MISSING',
      (m.ledgerSum / 100).toFixed(2),
      (m.difference / 100).toFixed(2),
      m.difference,
    ])
    downloadCsv('balance-reconciliation.csv', headers, rows)
    toast.success(
      rows.length === 0
        ? 'Exported empty reconciliation report (0 mismatches)'
        : `Exported ${rows.length} reconciliation mismatch(es)`,
    )
  }

  if (!canView) {
    return (
      <div className="py-12 text-center">
        <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Access Restricted</h2>
        <p className="text-muted-foreground">
          Reconciliation is restricted to owners and super-admins with balance permission.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Balance Reconciliation</h1>
          <p className="text-muted-foreground mt-1">
            Audit provider wallet balances against the sum of immutable ledger transactions
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`me-2 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Run Check
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={!reconciliation}
          >
            <Download className="me-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <ReconciliationView />
    </div>
  )
}
