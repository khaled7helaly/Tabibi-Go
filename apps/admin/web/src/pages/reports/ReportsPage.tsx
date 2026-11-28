/**
 * src/pages/reports/ReportsPage.tsx
 * ------------------------------------------------------------------
 * GET /reports/* — overview cards, the bookings and revenue series (bar
 * charts, no gaps), and the top services / providers lists. Ranges are Egypt
 * dates (both days included, at most 366; groupBy day up to 92 days, else
 * month). Default range: the last 30 days ending today in Cairo.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { FilterTabs, LoadErrorCard } from '@/components/data/list-helpers'
import { MiniBars } from '@/components/reports/MiniBars'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DatePicker } from '@/components/ui/date-picker'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { BOOKING_STATUSES } from '@/features/bookings/bookingsApi'
import {
  useGetReportBookingsQuery,
  useGetReportOverviewQuery,
  useGetReportRevenueQuery,
  useGetTopProvidersQuery,
  useGetTopServicesQuery,
  type GroupBy,
} from '@/features/reports/reportsApi'
import { addDaysYmd, cairoToday, daysBetweenYmd, formatEgp, formatNumber, formatPiastres, formatSignedPiastres } from '@/lib/format'

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-xl font-semibold" dir="ltr">
          {value}
        </p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  )
}

export function ReportsPage() {
  const { t, i18n } = useTranslation()
  const today = cairoToday()
  const [fromInput, setFromInput] = useState(addDaysYmd(today, -29))
  const [toInput, setToInput] = useState(today)
  const [range, setRange] = useState({ from: addDaysYmd(today, -29), to: today })
  const [groupBy, setGroupBy] = useState<GroupBy>('day')

  const rangeDays = daysBetweenYmd(fromInput, toInput) + 1
  const rangeError =
    fromInput > toInput
      ? t('reports.errorOrder')
      : rangeDays > 366
        ? t('reports.errorTooLong')
        : null
  const dayAllowed = daysBetweenYmd(range.from, range.to) + 1 <= 92

  const overview = useGetReportOverviewQuery(range)
  const bookings = useGetReportBookingsQuery({ ...range, groupBy })
  const revenue = useGetReportRevenueQuery({ ...range, groupBy })
  const topServices = useGetTopServicesQuery({ ...range, limit: 10 })
  const topProviders = useGetTopProvidersQuery({ ...range, limit: 10 })

  const isError =
    overview.isError || bookings.isError || revenue.isError || topServices.isError || topProviders.isError
  const retry = () => {
    overview.refetch()
    bookings.refetch()
    revenue.refetch()
    topServices.refetch()
    topProviders.refetch()
  }

  const nonzeroStatuses = (byStatus: Record<string, number>) =>
    BOOKING_STATUSES.filter((s) => byStatus[s] > 0)
      .map((s) => `${t(`bookings.status.${s}`)}: ${formatNumber(byStatus[s])}`)
      .join(' · ')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('reports.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('reports.description')}</p>
      </div>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          if (rangeError) return
          setRange({ from: fromInput, to: toInput })
          if (daysBetweenYmd(fromInput, toInput) + 1 > 92) setGroupBy('month')
        }}
      >
        <div className="space-y-1">
          <Label htmlFor="reports-from" className="text-xs">
            {t('reports.fromLabel')}
          </Label>
          <DatePicker id="reports-from" value={fromInput} onChange={setFromInput} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="reports-to" className="text-xs">
            {t('reports.toLabel')}
          </Label>
          <DatePicker id="reports-to" value={toInput} onChange={setToInput} />
        </div>
        <Button type="submit" variant="outline" disabled={rangeError !== null}>
          {t('common.apply')}
        </Button>
        {rangeError && <p className="text-xs text-destructive">{rangeError}</p>}
        <FilterTabs
          tabs={[
            { value: 'day', labelKey: 'reports.groupDay' },
            { value: 'month', labelKey: 'reports.groupMonth' },
          ]}
          value={groupBy}
          onChange={(value) => {
            if (value === 'day' && !dayAllowed) return
            setGroupBy(value as GroupBy)
          }}
          label={t('reports.groupLabel')}
        />
        {!dayAllowed && <p className="text-xs text-muted-foreground">{t('reports.dayTooLong')}</p>}
      </form>

      {isError && <LoadErrorCard onRetry={retry} />}

      {overview.data && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label={t('reports.statBookingsCreated')}
            value={formatNumber(overview.data.bookings.created)}
            hint={nonzeroStatuses(overview.data.bookings.byStatus)}
          />
          <Stat
            label={t('reports.statCompletedValue')}
            value={formatEgp(overview.data.bookings.completedValueEgp)}
          />
          <Stat
            label={t('reports.statCommission')}
            value={formatPiastres(overview.data.money.commissionPiastres)}
          />
          <Stat
            label={t('reports.statTopUps')}
            value={formatPiastres(overview.data.money.topUps.amountPiastres)}
            hint={t('reports.topUpsCount', { count: formatNumber(overview.data.money.topUps.count) })}
          />
          <Stat
            label={t('reports.statAdjustments')}
            value={formatSignedPiastres(overview.data.money.adjustmentsNetPiastres)}
          />
          <Stat
            label={t('reports.statNewPatients')}
            value={formatNumber(overview.data.people.newPatients)}
          />
          <Stat
            label={t('reports.statNewProviders')}
            value={formatNumber(overview.data.people.newProviders)}
            hint={t('reports.approvedApplications', {
              count: formatNumber(overview.data.people.applicationsApproved),
            })}
          />
          <Stat
            label={t('reports.statCatalog')}
            value={formatNumber(overview.data.catalog.activeCatalogItems)}
            hint={t('reports.publishedCards', { count: formatNumber(overview.data.catalog.publishedCards) })}
          />
        </div>
      )}

      {bookings.data && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('reports.bookingsSeries')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <MiniBars
              points={bookings.data.series.map((point) => ({ period: point.period, value: point.total }))}
            />
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('reports.colPeriod')}</TableHead>
                  <TableHead className="text-end">{t('reports.colTotal')}</TableHead>
                  <TableHead>{t('reports.colByStatus')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings.data.series
                  .filter((point) => point.total > 0)
                  .map((point) => (
                    <TableRow key={point.period}>
                      <TableCell dir="ltr">{point.period}</TableCell>
                      <TableCell className="text-end font-medium">{formatNumber(point.total)}</TableCell>
                      <TableCell className="text-muted-foreground">{nonzeroStatuses(point.byStatus)}</TableCell>
                    </TableRow>
                  ))}
                {bookings.data.series.every((point) => point.total === 0) && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      {t('reports.emptySeries')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {revenue.data && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('reports.revenueSeries')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <MiniBars
              points={revenue.data.series.map((point) => ({
                period: point.period,
                value: point.commissionPiastres,
              }))}
              formatValue={(value) => formatPiastres(value)}
            />
            <p className="text-sm text-muted-foreground">
              {t('reports.revenueTotals', {
                commission: formatPiastres(revenue.data.totals.commissionPiastres),
                count: formatNumber(revenue.data.totals.commissionCount),
                topUps: formatPiastres(revenue.data.totals.topUpsPiastres),
                adjustments: formatSignedPiastres(revenue.data.totals.adjustmentsNetPiastres),
              })}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {topServices.data && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('reports.topServices')}</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('reports.colService')}</TableHead>
                  <TableHead className="text-end">{t('reports.colBookings')}</TableHead>
                  <TableHead className="text-end">{t('reports.colValue')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topServices.data.services.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      {t('reports.emptyTop')}
                    </TableCell>
                  </TableRow>
                )}
                {topServices.data.services.map((row) => (
                  <TableRow key={row.catalog.id}>
                    <TableCell className="font-medium">
                      {row.catalog.code
                        ? `${row.catalog.code} · ${i18n.language === 'ar' ? row.catalog.nameAr : (row.catalog.nameEn ?? row.catalog.nameAr)}`
                        : '—'}
                    </TableCell>
                    <TableCell className="text-end">{formatNumber(row.bookings)}</TableCell>
                    <TableCell className="text-end" dir="ltr">
                      {formatEgp(row.valueEgp)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}

        {topProviders.data && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('reports.topProviders')}</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('reports.colProvider')}</TableHead>
                  <TableHead className="text-end">{t('reports.colBookings')}</TableHead>
                  <TableHead className="text-end">{t('reports.colValue')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topProviders.data.providers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      {t('reports.emptyTop')}
                    </TableCell>
                  </TableRow>
                )}
                {topProviders.data.providers.map((row) => (
                  <TableRow key={row.provider.id}>
                    <TableCell className="font-medium">{row.provider.fullName ?? '—'}</TableCell>
                    <TableCell className="text-end">{formatNumber(row.bookings)}</TableCell>
                    <TableCell className="text-end" dir="ltr">
                      {formatEgp(row.valueEgp)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    </div>
  )
}
