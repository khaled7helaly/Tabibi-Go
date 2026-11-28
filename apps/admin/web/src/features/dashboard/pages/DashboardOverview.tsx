/**
 * src/features/dashboard/pages/DashboardOverview.tsx
 * ------------------------------------------------------------------
 * `/dashboard` — the console overview inside the dashboard shell.
 *
 * It reuses the exact same widgets as Home (denser, no hero) and then lists the
 * per-module control-center cards, so a signed-in staff member gets the whole
 * platform state on one screen.
 */

import { useAuth } from '@/hooks/useAuth'
import { formatDateTime } from '@/lib/format'

import { ControlCenterSections } from '../components/ControlCenterSections'
import { OverviewGrid } from '../components/OverviewGrid'
import { useDashboard } from '../hooks/useDashboard'
import { useHomeOverview } from '../hooks/useHomeOverview'

export function DashboardOverview() {
  const { user } = useAuth()
  const { generatedAt } = useDashboard()
  const overview = useHomeOverview()

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome back, {user?.name || 'Admin'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Everything the console is tracking right now — bookings, verifications and provider
            finance.
          </p>
        </div>
        {generatedAt && (
          <p className="text-xs text-muted-foreground">Updated {formatDateTime(generatedAt)}</p>
        )}
      </header>

      <OverviewGrid overview={overview} compact />

      <ControlCenterSections />
    </div>
  )
}

export default DashboardOverview
