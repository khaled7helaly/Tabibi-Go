/**
 * src/features/dashboard/components/OverviewGrid.tsx
 * ------------------------------------------------------------------
 * The reference layout grid, shared by Home (below the hero) and the
 * `/dashboard` overview (denser, no hero):
 *
 *   three KPI cards · main throughput chart · schedule + quick actions
 *   → a wide recent-bookings table with status pills, search and filter
 *
 * It is purely presentational: the caller owns the single `useHomeOverview()`
 * call so the same queries are never mounted twice on one screen.
 */

import { useMemo } from 'react'
import { Gauge } from 'lucide-react'

import type { NavItem } from '@/components/layout/nav-config'
import { navItemsForRole } from '@/components/layout/nav-config'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAccess } from '@/hooks/useAccess'
import { cn } from '@/lib/utils'
import { ROUTES } from '@/routes/paths'

import type { HomeOverview } from '../hooks/useHomeOverview'
import { DataTableCard } from './DataTableCard'
import { QuickActionsCard, type QuickAction } from './QuickActionsCard'
import { ScheduleCard } from './ScheduleCard'
import { StatCard } from './StatCard'
import { TrendChartCard } from './TrendChartCard'

/**
 * The modules the quick-action chips deep-link into, in priority order. Only the
 * ones the signed-in role may actually open are rendered (see `nav-config`).
 */
const QUICK_ACTION_HREFS = [
  ROUTES.providers,
  ROUTES.finance.topups,
  ROUTES.bookings,
  ROUTES.patients,
  ROUTES.services,
]

interface OverviewGridProps {
  overview: HomeOverview
  /** Tighter gaps and a smaller chart, for the dashboard overview. */
  compact?: boolean
  className?: string
}

export function OverviewGrid({ overview, compact = false, className }: OverviewGridProps) {
  const { role, permissions } = useAccess()

  const {
    kpis,
    trendPoints,
    trendHeadline,
    trendDelta,
    rangeOptions,
    rangeDays,
    setRangeDays,
    scheduleEvents,
    tableRows,
    canViewReports,
    isLoading,
    isError,
    isTableLoading,
    isTableError,
    isScheduleLoading,
    isScheduleError,
  } = overview

  const quickActions = useMemo<QuickAction[]>(() => {
    const items = navItemsForRole(role, permissions)

    return QUICK_ACTION_HREFS.map((href) => items.find((item) => item.href === href))
      .filter((item): item is NavItem => item !== undefined)
      .slice(0, 3)
      .map((item) => ({
        id: item.href,
        label: item.label,
        description: item.hint ?? '',
        href: item.href,
        icon: item.icon,
      }))
  }, [role, permissions])

  const gridGap = compact ? 'gap-3' : 'gap-4'
  const stackGap = compact ? 'gap-3' : 'gap-4'

  return (
    <div className={cn(compact ? 'space-y-3' : 'space-y-4', className)}>
      <div className={cn('grid lg:grid-cols-2 xl:grid-cols-12', gridGap)}>
        {/* ── KPI column ─────────────────────────────────────────────── */}
        <div className={cn('flex flex-col xl:col-span-3', stackGap)}>
          {kpis.map((kpi) => (
            <StatCard
              key={kpi.id}
              label={kpi.label}
              value={kpi.value}
              format={kpi.format}
              delta={kpi.delta}
              caption={kpi.caption}
              series={kpi.series}
              icon={kpi.icon}
              isLoading={isLoading}
            />
          ))}
        </div>

        {/* ── Main chart ─────────────────────────────────────────────── */}
        <div className="xl:col-span-6">
          {canViewReports ? (
            <TrendChartCard
              title="Booking throughput"
              description={`Bookings created, completed and cancelled over the last ${rangeDays} days`}
              points={trendPoints}
              headlineValue={trendHeadline}
              delta={trendDelta}
              deltaCaption={`vs previous ${rangeDays} days`}
              primaryLabel="Completed"
              secondaryLabel="Cancelled"
              ranges={rangeOptions}
              rangeDays={rangeDays}
              onRangeChange={setRangeDays}
              isLoading={isLoading}
              isError={isError}
              className="h-full"
            />
          ) : (
            <Card className="h-full rounded-2xl">
              <CardHeader className="pb-4">
                <CardTitle className="text-[15px]">Booking throughput</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  Bookings created, completed and cancelled over time
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid h-[240px] place-items-center rounded-xl border border-dashed border-border px-6 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <Gauge aria-hidden="true" className="h-5 w-5 text-muted-foreground" />
                    <p className="text-sm font-medium">Reports access required</p>
                    <p className="text-xs text-muted-foreground">
                      Ask an owner to grant the Reports permission to see the throughput trend.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* ── Schedule + quick actions ───────────────────────────────── */}
        <div className={cn('flex flex-col xl:col-span-3', stackGap)}>
          <ScheduleCard
            title="Assessment schedule"
            description="Interviews & exams, next 7 days"
            events={scheduleEvents}
            isLoading={isScheduleLoading}
            isError={isScheduleError}
            addHref={ROUTES.providers}
            addLabel="Open provider assessments"
          />
          <QuickActionsCard
            question="What needs your attention today?"
            hint="Jump straight into the queue that matters."
            actions={quickActions}
            className="mt-auto"
          />
        </div>
      </div>

      {/* ── Wide records table ───────────────────────────────────────── */}
      <DataTableCard
        title="Recent bookings"
        description="The latest home visits and orders created across the platform"
        rows={tableRows}
        rowHref={ROUTES.bookings}
        searchPlaceholder="Search bookings…"
        isLoading={isTableLoading}
        isError={isTableError}
        emptyLabel="No bookings have been created yet."
      />
    </div>
  )
}
