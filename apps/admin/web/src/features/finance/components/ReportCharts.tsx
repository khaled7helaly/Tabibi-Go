/**
 * src/features/finance/components/ReportCharts.tsx
 * ------------------------------------------------------------------
 * Financial & Operational Reports charts aligned with backend /reports contracts:
 * - Piastre fields (`commissionPiastres`, `topUpsPiastres`, `adjustmentsNetPiastres`) -> formatPiastres
 * - EGP fields (`completedValueEgp`, `valueEgp`) -> formatEgp
 */

import * as React from 'react'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { AlertTriangle, Calendar, TrendingUp, Users, Stethoscope, DollarSign } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  addDaysYmd,
  formatEgp,
  formatEnumLabel,
  formatNumber,
  formatPiastres,
  getCairoDateYmd,
  toCairoDayIso,
} from '@/lib/format'
import { queryErrorMessage } from '@/lib/queryError'
import { cn } from '@/lib/utils'
import {
  useBookingsReport,
  useOverviewReport,
  useRevenueReport,
  useTopProvidersReport,
  useTopServicesReport,
} from '../hooks/useFinance'
import type { ReportGroupBy } from '../types'

interface ReportChartsProps {
  className?: string
  defaultFrom?: string
  defaultTo?: string
  from?: string
  to?: string
  groupBy?: ReportGroupBy
  onRangeChange?: (next: { from: string; to: string; groupBy?: ReportGroupBy }) => void
}

type RevenueMetric = 'commissionPiastres' | 'topUpsPiastres' | 'adjustmentsNetPiastres'

const PIE_COLORS = ['#0f766e', '#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed', '#64748b']

function diffDaysInclusive(fromYmd: string, toYmd: string): number {
  const fromMs = Date.parse(`${fromYmd}T00:00:00Z`)
  const toMs = Date.parse(`${toYmd}T00:00:00Z`)
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return 0
  return Math.floor((toMs - fromMs) / 86400000) + 1
}

interface CustomTooltipPayloadItem {
  name?: string
  value?: number
  color?: string
}

interface CustomTooltipProps {
  active?: boolean
  label?: string
  payload?: CustomTooltipPayloadItem[]
  formatValue: (val: number) => string
}

function ChartTooltip({ active, label, payload, formatValue }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md text-popover-foreground">
      {label && <div className="font-semibold mb-1">{label}</div>}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="font-mono font-medium">
            {formatValue(typeof entry.value === 'number' ? entry.value : 0)}
          </span>
        </div>
      ))}
    </div>
  )
}

export function ReportCharts({
  className,
  defaultFrom,
  defaultTo,
  from: controlledFrom,
  to: controlledTo,
  groupBy: controlledGroupBy,
  onRangeChange,
}: ReportChartsProps) {
  const [internalRange, setInternalRange] = React.useState(() => {
    const today = defaultTo ?? getCairoDateYmd()
    return {
      from: defaultFrom ?? addDaysYmd(today, -29),
      to: today,
      groupBy: 'day' as ReportGroupBy,
    }
  })

  const [revenueMetric, setRevenueMetric] = React.useState<RevenueMetric>('commissionPiastres')

  const fromYmd = controlledFrom ?? internalRange.from
  const toYmd = controlledTo ?? internalRange.to
  const requestedGroupBy = controlledGroupBy ?? internalRange.groupBy

  const daysCount = diffDaysInclusive(fromYmd, toYmd)
  const isInvalidOrder = Boolean(fromYmd && toYmd && fromYmd > toYmd)
  const exceedsMaxDays = daysCount > 366
  const effectiveGroupBy: ReportGroupBy = daysCount > 92 ? 'month' : requestedGroupBy

  // Convert Cairo YYYY-MM-DD dates into strict [from, to) ISO instants with +02:00/+03:00 offset
  const apiRange = React.useMemo(() => {
    if (!fromYmd || !toYmd || isInvalidOrder || exceedsMaxDays) {
      const today = getCairoDateYmd()
      return {
        from: toCairoDayIso(addDaysYmd(today, -29)),
        to: toCairoDayIso(addDaysYmd(today, 1)),
      }
    }
    return {
      from: toCairoDayIso(fromYmd),
      to: toCairoDayIso(addDaysYmd(toYmd, 1)),
    }
  }, [fromYmd, toYmd, isInvalidOrder, exceedsMaxDays])

  const { report: overview, isLoading: overviewLoading, error: overviewError } = useOverviewReport(
    apiRange.from,
    apiRange.to,
  )
  const { report: bookingsReport, isLoading: bookingsLoading } = useBookingsReport({
    from: apiRange.from,
    to: apiRange.to,
    groupBy: effectiveGroupBy,
  })
  const { report: revenueReport, isLoading: revenueLoading } = useRevenueReport({
    from: apiRange.from,
    to: apiRange.to,
    groupBy: effectiveGroupBy,
  })
  const { report: topServicesReport } = useTopServicesReport({
    from: apiRange.from,
    to: apiRange.to,
    limit: 8,
  })
  const { report: topProvidersReport } = useTopProvidersReport({
    from: apiRange.from,
    to: apiRange.to,
    limit: 8,
  })

  const applyPreset = (days: number) => {
    const today = getCairoDateYmd()
    const nextFrom = addDaysYmd(today, -(days - 1))
    const nextGroupBy: ReportGroupBy = days > 92 ? 'month' : 'day'
    if (onRangeChange) {
      onRangeChange({ from: nextFrom, to: today, groupBy: nextGroupBy })
    } else {
      setInternalRange({ from: nextFrom, to: today, groupBy: nextGroupBy })
    }
  }

  const metricLabel =
    revenueMetric === 'commissionPiastres'
      ? 'Platform Commission'
      : revenueMetric === 'topUpsPiastres'
        ? 'Bank Top-ups'
        : 'Net Adjustments'

  const statusBreakdownData = React.useMemo(() => {
    if (!overview) return []
    return Object.entries(overview.bookings.byStatus)
      .filter(([, count]) => count > 0)
      .map(([status, count]) => ({
        name: formatEnumLabel(status),
        value: count,
      }))
  }, [overview])

  const revenueSeriesData = React.useMemo(() => {
    return (revenueReport?.series ?? []).map((pt) => ({
      period: pt.period,
      valuePiastres: pt[revenueMetric],
    }))
  }, [revenueReport, revenueMetric])

  const bookingsSeriesData = bookingsReport?.series ?? []
  const topServices = topServicesReport?.services ?? []
  const topProviders = topProvidersReport?.providers ?? []

  return (
    <div className={cn('space-y-6', className)}>
      {/* Standalone quick presets when uncontrolled */}
      {!onRangeChange && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>
              Range: {fromYmd} to {toYmd} ({daysCount}d, grouped by {effectiveGroupBy})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: '7D', days: 7 },
              { label: '30D', days: 30 },
              { label: '90D', days: 90 },
              { label: '1Y', days: 365 },
            ].map((preset) => (
              <Button
                key={preset.label}
                variant={daysCount === preset.days ? 'default' : 'outline'}
                size="sm"
                onClick={() => applyPreset(preset.days)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {(isInvalidOrder || exceedsMaxDays) && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {isInvalidOrder
              ? 'Start date must be on or before end date.'
              : 'Report window cannot exceed 366 days.'}
          </AlertDescription>
        </Alert>
      )}

      {daysCount > 92 && !exceedsMaxDays && !isInvalidOrder && requestedGroupBy === 'day' && (
        <Alert>
          <AlertDescription className="text-xs">
            Ranges longer than 92 days automatically group charts by month.
          </AlertDescription>
        </Alert>
      )}

      {overviewError ? (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {queryErrorMessage(overviewError, 'Failed to load financial overview report')}
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Overview KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <DollarSign className="h-3.5 w-3.5" />
              Platform Commission
            </CardDescription>
            <CardTitle className="text-2xl font-mono text-green-600 dark:text-green-400">
              {overviewLoading
                ? '...'
                : formatPiastres(overview?.money.commissionPiastres ?? 0)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Completed Bookings Value:{' '}
            <span className="font-mono font-medium text-foreground">
              {formatEgp(overview?.bookings.completedValueEgp ?? 0)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5" />
              Recorded Bank Top-ups
            </CardDescription>
            <CardTitle className="text-2xl font-mono">
              {overviewLoading
                ? '...'
                : formatPiastres(overview?.money.topUps.amountPiastres ?? 0)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {formatNumber(overview?.money.topUps.count ?? 0)} top-up transfer(s) • Net Adj:{' '}
            {formatPiastres(overview?.money.adjustmentsNetPiastres ?? 0)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Stethoscope className="h-3.5 w-3.5" />
              Bookings Created
            </CardDescription>
            <CardTitle className="text-2xl">
              {overviewLoading ? '...' : formatNumber(overview?.bookings.created ?? 0)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {formatNumber(overview?.catalog.publishedCards ?? 0)} active service cards
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              Growth &amp; Onboarding
            </CardDescription>
            <CardTitle className="text-2xl">
              {overviewLoading
                ? '...'
                : formatNumber(
                    (overview?.people.newPatients ?? 0) + (overview?.people.newProviders ?? 0),
                  )}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {overview?.people.newPatients ?? 0} patients • {overview?.people.newProviders ?? 0}{' '}
            providers ({overview?.people.applicationsApproved ?? 0} approved)
          </CardContent>
        </Card>
      </div>

      {/* Revenue & Bookings Time Series */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Financial Volume Trend</CardTitle>
              <CardDescription>
                {metricLabel} ({effectiveGroupBy}ly)
              </CardDescription>
            </div>
            <Select
              value={revenueMetric}
              onValueChange={(v) => setRevenueMetric(v as RevenueMetric)}
            >
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="commissionPiastres">Commission Income</SelectItem>
                <SelectItem value="topUpsPiastres">Bank Top-ups</SelectItem>
                <SelectItem value="adjustmentsNetPiastres">Net Adjustments</SelectItem>
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent>
            {revenueLoading ? (
              <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
                Loading revenue chart...
              </div>
            ) : revenueSeriesData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-sm text-muted-foreground border rounded-md">
                No financial transactions recorded in this period.
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v: number) => `${(v / 100).toFixed(0)}`}
                    />
                    <Tooltip
                      content={
                        <ChartTooltip formatValue={(val) => formatPiastres(val)} />
                      }
                    />
                    <Area
                      type="monotone"
                      dataKey="valuePiastres"
                      name={metricLabel}
                      stroke="#0f766e"
                      fill="#0f766e"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Bookings Volume Trend</CardTitle>
            <CardDescription>Bookings created per {effectiveGroupBy}</CardDescription>
          </CardHeader>
          <CardContent>
            {bookingsLoading ? (
              <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
                Loading bookings chart...
              </div>
            ) : bookingsSeriesData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-sm text-muted-foreground border rounded-md">
                No bookings created in this period.
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bookingsSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip
                      content={
                        <ChartTooltip formatValue={(val) => `${formatNumber(val)} bookings`} />
                      }
                    />
                    <Bar dataKey="total" name="Bookings" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Status Distribution + Top Services + Top Providers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Booking Status Breakdown</CardTitle>
            <CardDescription>Distribution across selected range</CardDescription>
          </CardHeader>
          <CardContent>
            {statusBreakdownData.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-sm text-muted-foreground border rounded-md">
                No bookings in range.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusBreakdownData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={38}
                        outerRadius={68}
                        paddingAngle={2}
                      >
                        {statusBreakdownData.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        content={
                          <ChartTooltip formatValue={(val) => `${formatNumber(val)} bookings`} />
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {statusBreakdownData.map((entry, idx) => (
                    <div key={entry.name} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 truncate">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        <span className="truncate">{entry.name}</span>
                      </span>
                      <span className="font-mono font-semibold">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Services</CardTitle>
            <CardDescription>Completed bookings value (EGP)</CardDescription>
          </CardHeader>
          <CardContent>
            {topServices.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground border rounded-md">
                No completed service bookings in range.
              </div>
            ) : (
              <div className="space-y-3">
                {topServices.map((item, idx) => {
                  const title =
                    item.catalog.nameEn ||
                    item.catalog.nameAr ||
                    item.catalog.code ||
                    item.catalog.id
                  return (
                    <div
                      key={item.catalog.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="outline" className="w-6 justify-center shrink-0">
                          {idx + 1}
                        </Badge>
                        <div className="truncate font-medium" title={title}>
                          {title}
                        </div>
                      </div>
                      <div className="text-end shrink-0">
                        <div className="font-mono font-semibold">{formatEgp(item.valueEgp)}</div>
                        <div className="text-xs text-muted-foreground">
                          {item.bookings} bookings
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Providers</CardTitle>
            <CardDescription>Completed bookings value (EGP)</CardDescription>
          </CardHeader>
          <CardContent>
            {topProviders.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground border rounded-md">
                No completed provider bookings in range.
              </div>
            ) : (
              <div className="space-y-3">
                {topProviders.map((item, idx) => {
                  const name = item.provider.fullName ?? 'Unnamed Provider'
                  return (
                    <div
                      key={item.provider.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="outline" className="w-6 justify-center shrink-0">
                          {idx + 1}
                        </Badge>
                        <div className="truncate font-medium" title={name}>
                          {name}
                        </div>
                      </div>
                      <div className="text-end shrink-0">
                        <div className="font-mono font-semibold">{formatEgp(item.valueEgp)}</div>
                        <div className="text-xs text-muted-foreground">
                          {item.bookings} bookings
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
