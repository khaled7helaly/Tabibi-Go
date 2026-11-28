/**
 * src/features/dashboard/hooks/useHomeOverview.ts
 * ------------------------------------------------------------------
 * Composes every piece of real data the Home page needs, in one place.
 *
 * Nothing here is invented: the KPIs, the trend, the hero previews, the schedule
 * and the records table are all derived from endpoints and sections that already
 * exist in the console —
 *
 *   · useDashboard()            → assessments.upcoming, services.upcomingExams,
 *                                 bookings / providers / patients / balance
 *   · useBookingsReport()       → the trend chart series + throughput KPIs
 *   · useOverviewReport()       → booking totals, commission, new patients
 *   · useBookingsList()         → the recent-records table
 *
 * The three report endpoints sit behind the real `reports` permission, so the
 * role-aware fallbacks below use the dashboard sections instead of showing a
 * permission error on an otherwise healthy page.
 */

import { useMemo, useState } from 'react'
import { BadgeCheck, CalendarDays, TrendingUp, type LucideIcon } from 'lucide-react'

import type { BookingListItem, BookingStatus } from '@/features/bookings/types'
import {
  getBookingSourceLabel,
  getPaymentStatusLabel,
} from '@/features/bookings/types'
import { useBookingsList } from '@/features/bookings/hooks/useBookings'
import { useBookingsReport, useOverviewReport } from '@/features/finance/hooks/useFinance'
import { useAccess } from '@/hooks/useAccess'
import {
  addDaysYmd,
  formatEnumLabel,
  formatPiastres,
  formatRelativeTime,
  getCairoDateYmd,
} from '@/lib/format'

import type { DataTableRow } from '../components/DataTableCard'
import type { HeroPreviewItem } from '../components/HeroGreeting'
import type { ScheduleEvent } from '../components/ScheduleCard'
import type { TrendPoint } from '../components/TrendChart'
import type { TrendRangeOption } from '../components/TrendChartCard'
import type { AssessmentsSection, ServicesSection } from '../types'
import { useDashboard } from './useDashboard'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface HomeKpi {
  id: string
  label: string
  value: number
  /** Formats the animated number (defaults to a grouped integer). */
  format?: (value: number) => string
  /** Fractional change vs the previous window. `null` when no comparison exists. */
  delta: number | null
  caption: string
  /** Raw per-period samples driving the card's mini visual. */
  series: number[]
  icon: LucideIcon
}

export interface HomeOverview {
  kpis: HomeKpi[]
  trendPoints: TrendPoint[]
  trendHeadline: number
  trendDelta: number | null
  rangeOptions: TrendRangeOption[]
  rangeDays: number
  setRangeDays: (days: number) => void
  scheduleEvents: ScheduleEvent[]
  heroPreviews: HeroPreviewItem[]
  tableRows: DataTableRow[]
  /** The current role may read the finance reports. */
  canViewReports: boolean
  isLoading: boolean
  isError: boolean
  isTableLoading: boolean
  isTableError: boolean
  /** Schedule/preview data comes from the dashboard query. */
  isScheduleLoading: boolean
  isScheduleError: boolean
}

// ---------------------------------------------------------------------------
// Constants & helpers
// ---------------------------------------------------------------------------

export const RANGE_OPTIONS: TrendRangeOption[] = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
]

/**
 * How far through the booking lifecycle each status is, used by the table's
 * progress ring. Derived from BOOKING_STATUSES (the backend vocabulary).
 */
const PROGRESS_BY_STATUS: Record<BookingStatus, number> = {
  pending_provider: 20,
  confirmed: 40,
  upcoming: 60,
  in_progress: 80,
  completed: 100,
  rated: 100,
  provider_rejected: 0,
  cancelled: 0,
}

/** Narrows a dashboard section out of its `| { unavailable: true }` union. */
function pick<T extends object>(section: T | { unavailable: true } | undefined): T | null {
  if (!section || 'unavailable' in section) return null
  return section
}

/** Fractional change between two samples, or `null` when it cannot be computed. */
function deltaOf(current: number | undefined, previous: number | undefined): number | null {
  if (current === undefined || previous === undefined) return null
  if (previous === 0) return null
  return (current - previous) / previous
}

const dayFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })

/** Axis label for a report period (`YYYY-MM-DD` or `YYYY-MM`). */
function periodLabel(period: string): string {
  const parts = period.split('-').map(Number)
  if (parts.length >= 3 && parts.every((part) => !isNaN(part))) {
    return dayFormatter.format(new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])))
  }
  if (parts.length === 2 && parts.every((part) => !isNaN(part))) {
    return monthFormatter.format(new Date(Date.UTC(parts[0], parts[1] - 1, 1)))
  }
  return period
}

/** "Today" / "Tomorrow" / "Mon, 30 Nov" for the hero preview cards. */
function relativeDayLabel(date: Date): string {
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)

  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()
  if (sameDay(date, today)) return 'Today'
  if (sameDay(date, tomorrow)) return 'Tomorrow'
  return dayFormatter.format(date)
}

function timeLabelOf(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
}

function assessmentToEvent(item: AssessmentsSection['upcoming'][number]): ScheduleEvent {
  const provider = item.providerName ?? 'Provider'
  return {
    id: `assessment-${item.id}`,
    kind: item.kind,
    title: provider,
    subtitle: `${formatEnumLabel(item.type)} ${item.kind}`,
    startsAt: item.scheduledAt,
    participants: [provider],
  }
}

function examToEvent(item: ServicesSection['upcomingExams'][number]): ScheduleEvent {
  const provider = item.providerName ?? 'Provider'
  return {
    id: `exam-${item.id}`,
    kind: 'exam',
    title: item.serviceName ?? 'Service exam',
    subtitle: provider,
    startsAt: item.scheduledAt,
    participants: item.serviceName ? [provider, item.serviceName] : [provider],
  }
}

function toPreview(event: ScheduleEvent): HeroPreviewItem {
  const date = new Date(event.startsAt)
  const valid = !isNaN(date.getTime())
  return {
    id: event.id,
    kind: event.kind,
    title: event.title,
    meta: event.subtitle,
    timeLabel: valid ? timeLabelOf(date) : '--:--',
    dayLabel: valid ? relativeDayLabel(date) : 'Unscheduled',
  }
}

function toTableRow(booking: BookingListItem): DataTableRow {
  const service = booking.catalog?.nameAr ?? `${getBookingSourceLabel(booking.source)} booking`

  return {
    id: booking.id,
    name: booking.patient?.fullName ?? 'Patient (name hidden)',
    subtitle: service,
    icon: CalendarDays,
    chips: [
      getBookingSourceLabel(booking.source),
      getPaymentStatusLabel(booking.paymentStatus),
      booking.catalog?.code,
    ].filter((chip): chip is string => Boolean(chip)),
    people: booking.provider?.fullName ? [booking.provider.fullName] : [],
    progress: PROGRESS_BY_STATUS[booking.status],
    dueLabel: formatRelativeTime(booking.scheduledAt),
    status: booking.status,
  }
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useHomeOverview(): HomeOverview {
  const { hasPermission } = useAccess()
  const canViewReports = hasPermission('reports')

  const [rangeDays, setRangeDays] = useState(30)

  const { sections, isLoading: dashboardLoading, isError: dashboardError } = useDashboard()

  // Current window and the immediately preceding window of equal length, so the
  // delta pills compare like with like.
  const { from, to, previousFrom, previousTo, groupBy } = useMemo(() => {
    const today = getCairoDateYmd()
    const start = addDaysYmd(today, -(rangeDays - 1))
    const prevEnd = addDaysYmd(start, -1)
    const prevStart = addDaysYmd(prevEnd, -(rangeDays - 1))
    return {
      from: start,
      to: today,
      previousFrom: prevStart,
      previousTo: prevEnd,
      groupBy: rangeDays <= 31 ? ('day' as const) : ('month' as const),
    }
  }, [rangeDays])

  const bookingsNow = useBookingsReport({ from, to, groupBy })
  const bookingsPrevious = useBookingsReport({ from: previousFrom, to: previousTo, groupBy })
  const overviewNow = useOverviewReport(from, to)
  const overviewPrevious = useOverviewReport(previousFrom, previousTo)

  const {
    bookings,
    isLoading: bookingsListLoading,
    isError: bookingsListError,
  } = useBookingsList({ page: 1, limit: 8, sort: 'created_desc' })

  // ── Trend ────────────────────────────────────────────────────────────────
  const trendPoints = useMemo<TrendPoint[]>(
    () =>
      (bookingsNow.report?.series ?? []).map((point) => ({
        key: point.period,
        label: periodLabel(point.period),
        total: point.total,
        primary: point.byStatus.completed ?? 0,
        secondary: (point.byStatus.cancelled ?? 0) + (point.byStatus.provider_rejected ?? 0),
      })),
    [bookingsNow.report],
  )

  const trendTotals = useMemo(() => trendPoints.map((point) => point.total), [trendPoints])
  const trendHeadline = useMemo(
    () => trendTotals.reduce((sum, value) => sum + value, 0),
    [trendTotals],
  )
  const trendPreviousTotal = useMemo(
    () => (bookingsPrevious.report?.series ?? []).reduce((sum, point) => sum + point.total, 0),
    [bookingsPrevious.report],
  )

  const trendDelta = bookingsNow.report && bookingsPrevious.report
    ? deltaOf(trendHeadline, trendPreviousTotal)
    : null

  const completedSeries = useMemo(
    () =>
      (bookingsNow.report?.series ?? []).map((point) => point.byStatus.completed ?? 0),
    [bookingsNow.report],
  )

  // ── KPI fallbacks from the always-available dashboard sections ────────────
  const bookingsSection = pick(sections.bookings)
  const balanceSection = pick(sections.balance)

  const fallbackOpenBookings = bookingsSection
    ? Object.values(bookingsSection.open).reduce((sum, value) => sum + value, 0)
    : 0

  // ── KPIs ─────────────────────────────────────────────────────────────────
  const kpis = useMemo<HomeKpi[]>(() => {
    const caption = `vs previous ${rangeDays} days`

    if (!canViewReports) {
      return [
        {
          id: 'open-bookings',
          label: 'Open bookings',
          value: fallbackOpenBookings,
          delta: null,
          caption: 'Across every live stage',
          series: [],
          icon: CalendarDays,
        },
        {
          id: 'completed-7d',
          label: 'Completed (7 days)',
          value: bookingsSection?.completedLast7Days ?? 0,
          delta: null,
          caption: `Cancelled: ${bookingsSection?.cancelledLast7Days ?? 0}`,
          series: [],
          icon: BadgeCheck,
        },
        {
          id: 'pending-topups',
          label: 'Pending top-ups',
          value: balanceSection?.pendingTopupsAmount ?? 0,
          format: (value) => formatPiastres(value),
          delta: null,
          caption: `${balanceSection?.pendingTopups ?? 0} awaiting review`,
          series: [],
          icon: TrendingUp,
        },
      ]
    }

    return [
      {
        id: 'bookings-created',
        label: 'Bookings created',
        value: overviewNow.report?.bookings.created ?? trendHeadline,
        delta: deltaOf(overviewNow.report?.bookings.created, overviewPrevious.report?.bookings.created),
        caption,
        series: trendTotals,
        icon: CalendarDays,
      },
      {
        id: 'bookings-completed',
        label: 'Bookings completed',
        value:
          overviewNow.report?.bookings.byStatus.completed ??
          completedSeries.reduce((sum, value) => sum + value, 0),
        delta: deltaOf(
          overviewNow.report?.bookings.byStatus.completed,
          overviewPrevious.report?.bookings.byStatus.completed,
        ),
        caption,
        series: completedSeries,
        icon: BadgeCheck,
      },
      {
        id: 'commission',
        label: 'Platform commission',
        value: overviewNow.report?.money.commissionPiastres ?? 0,
        format: (value) => formatPiastres(value),
        delta: deltaOf(
          overviewNow.report?.money.commissionPiastres,
          overviewPrevious.report?.money.commissionPiastres,
        ),
        caption,
        series: [],
        icon: TrendingUp,
      },
    ]
  }, [
    canViewReports,
    rangeDays,
    overviewNow.report,
    overviewPrevious.report,
    trendHeadline,
    trendTotals,
    completedSeries,
    bookingsSection,
    balanceSection,
    fallbackOpenBookings,
  ])

  // ── Schedule + hero previews (real assessments / exams) ───────────────────
  const assessments = pick(sections.assessments)
  const services = pick(sections.services)

  const scheduleEvents = useMemo<ScheduleEvent[]>(() => {
    const items = [
      ...(assessments?.upcoming ?? []).map(assessmentToEvent),
      ...(services?.upcomingExams ?? []).map(examToEvent),
    ]
    return items
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .slice(0, 6)
  }, [assessments, services])

  const heroPreviews = useMemo<HeroPreviewItem[]>(
    () => scheduleEvents.slice(0, 3).map(toPreview),
    [scheduleEvents],
  )

  // ── Recent records ────────────────────────────────────────────────────────
  const tableRows = useMemo<DataTableRow[]>(() => bookings.map(toTableRow), [bookings])

  const scheduleLoading = dashboardLoading
  const scheduleUnavailable = !dashboardError && !assessments && !services && !dashboardLoading
  const isScheduleError = dashboardError || scheduleUnavailable

  const isError = (canViewReports && bookingsNow.error !== undefined) || dashboardError
  const isLoading =
    dashboardLoading ||
    (canViewReports && (bookingsNow.isLoading || overviewNow.isLoading))

  return {
    kpis,
    trendPoints,
    trendHeadline,
    trendDelta,
    rangeOptions: RANGE_OPTIONS,
    rangeDays,
    setRangeDays,
    scheduleEvents,
    heroPreviews,
    tableRows,
    canViewReports,
    isLoading,
    isError,
    isTableLoading: bookingsListLoading,
    isTableError: bookingsListError ?? false,
    isScheduleLoading: scheduleLoading,
    isScheduleError,
  }
}
