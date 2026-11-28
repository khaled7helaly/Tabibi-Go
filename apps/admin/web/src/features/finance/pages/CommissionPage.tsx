/**
 * src/features/finance/pages/CommissionPage.tsx
 * ------------------------------------------------------------------
 * Commission rate management page (owner/super-admin only).
 */

import { RefreshCw, Loader2, AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { CommissionCard } from '../components/CommissionCard'
import { useCommissionRate } from '../hooks/useFinance'
import { useAccess } from '@/hooks/useAccess'

export function CommissionPage() {
  const { role, hasPermission } = useAccess()
  const canView = hasPermission('commission')
  const canUpdate = role === 'owner' || role === 'super-admin'

  const { commission, isLoading, refetch } = useCommissionRate()

  const handleRefresh = async () => {
    try {
      await refetch()
      toast.success('Commission data refreshed')
    } catch {
      toast.error('Failed to refresh commission data')
    }
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Commission Rate</h1>
            <p className="text-muted-foreground mt-1">Configure platform commission percentage</p>
          </div>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Access Denied</h3>
            <p className="text-muted-foreground">
              You don't have permission to view commission settings.
              Contact your administrator for access.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Commission Rate</h1>
          <p className="text-muted-foreground mt-1">Configure platform commission percentage</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading} className="gap-1">
            {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Refresh
          </Button>
        </div>
      </div>

      {/* Commission Card */}
      <CommissionCard
        commission={commission ?? null}
        canUpdate={canUpdate}
        isLoading={isLoading}
      />

      {/* Info Section */}
      <Card>
        <CardHeader>
          <CardTitle>How Commission Works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="outline">
            <AlertDescription className="space-y-3 text-sm">
              <p>
                <strong>Platform Commission:</strong> A percentage deducted from each booking amount as the platform's fee.
              </p>
              <p>
                <strong>Calculation:</strong> Commission = Booking Amount × (Commission Rate / 100)
              </p>
              <p>
                <strong>Provider Receives:</strong> Booking Amount - Commission
              </p>
              <p>
                <strong>Timing:</strong> Commission is calculated and deducted at the time of booking creation.
              </p>
              <p>
                <strong>Historical Rates:</strong> Changing the commission rate only affects future bookings.
                Existing bookings retain their original commission rate.
              </p>
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="border-dashed">
              <CardContent className="pt-4">
                <h4 className="font-medium mb-2">Example: 15% Commission</h4>
                <div className="space-y-1 text-sm font-mono">
                  <div className="flex justify-between"><span>Booking:</span> <span>1,000.00 EGP</span></div>
                  <div className="flex justify-between text-red-600"><span>Commission (15%):</span> <span>-150.00 EGP</span></div>
                  <div className="flex justify-between border-t pt-1 font-bold text-green-600"><span>Provider:</span> <span>850.00 EGP</span></div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-dashed">
              <CardContent className="pt-4">
                <h4 className="font-medium mb-2">Example: 20% Commission</h4>
                <div className="space-y-1 text-sm font-mono">
                  <div className="flex justify-between"><span>Booking:</span> <span>1,000.00 EGP</span></div>
                  <div className="flex justify-between text-red-600"><span>Commission (20%):</span> <span>-200.00 EGP</span></div>
                  <div className="flex justify-between border-t pt-1 font-bold text-green-600"><span>Provider:</span> <span>800.00 EGP</span></div>
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      {/* Permissions Note */}
      {!canUpdate && (
        <Alert variant="secondary">
          <AlertDescription className="text-sm">
            <strong>View-only mode:</strong> Only owners and super-admins can modify the commission rate.
            Contact your administrator if you need to make changes.
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}