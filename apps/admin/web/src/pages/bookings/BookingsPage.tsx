/**
 * src/pages/bookings/BookingsPage.tsx
 * ------------------------------------------------------------------
 * GET /bookings — the bookings monitor (read only; no admin cancel or
 * refund). Filters: status, source, payment status, a scheduled range (Cairo
 * dates, both days included) and the sort. A row opens the booking detail.
 */

import { useState } from 'react'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'

import { BookingStatusBadge, PaymentStatusBadge } from '@/components/bookings/booking-badges'
import { LoadErrorCard, Pager } from '@/components/data/list-helpers'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DatePicker } from '@/components/ui/date-picker'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  BOOKING_SOURCES,
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  useGetBookingsQuery,
  type BookingSort,
} from '@/features/bookings/bookingsApi'
import { formatDateTime, formatEgp } from '@/lib/format'

const PAGE_SIZE = 20

export function BookingsPage() {
  const { t } = useTranslation()
  const navigate = useVtNavigate()
  const [status, setStatus] = useState<string>('all')
  const [source, setSource] = useState<string>('all')
  const [paymentStatus, setPaymentStatus] = useState<string>('all')
  const [sort, setSort] = useState<BookingSort>('created_desc')
  const [fromInput, setFromInput] = useState('')
  const [toInput, setToInput] = useState('')
  const [range, setRange] = useState({ from: '', to: '' })
  const [page, setPage] = useState(1)

  const { data, isLoading, isError, refetch } = useGetBookingsQuery({
    status: status as never,
    source: source as never,
    paymentStatus: paymentStatus as never,
    from: range.from,
    to: range.to,
    sort,
    page,
  })

  const resetPage = () => setPage(1)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('bookings.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('bookings.description')}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value)
            resetPage()
          }}
        >
          <SelectTrigger className="w-52" aria-label={t('bookings.statusLabel')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('bookings.allStatuses')}</SelectItem>
            {BOOKING_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {t(`bookings.status.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={source}
          onValueChange={(value) => {
            setSource(value)
            resetPage()
          }}
        >
          <SelectTrigger className="w-44" aria-label={t('bookings.sourceLabel')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('bookings.allSources')}</SelectItem>
            {BOOKING_SOURCES.map((s) => (
              <SelectItem key={s} value={s}>
                {t(`bookings.source.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={paymentStatus}
          onValueChange={(value) => {
            setPaymentStatus(value)
            resetPage()
          }}
        >
          <SelectTrigger className="w-44" aria-label={t('bookings.paymentLabel')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('bookings.allPayments')}</SelectItem>
            {PAYMENT_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {t(`bookings.payment.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={sort}
          onValueChange={(value) => {
            setSort(value as BookingSort)
            resetPage()
          }}
        >
          <SelectTrigger className="w-52" aria-label={t('bookings.sortLabel')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="created_desc">{t('bookings.sort.created_desc')}</SelectItem>
            <SelectItem value="scheduled_asc">{t('bookings.sort.scheduled_asc')}</SelectItem>
            <SelectItem value="scheduled_desc">{t('bookings.sort.scheduled_desc')}</SelectItem>
          </SelectContent>
        </Select>
        <form
          className="flex items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            setRange({ from: fromInput, to: toInput })
            resetPage()
          }}
        >
          <div className="space-y-1">
            <Label htmlFor="bookings-from" className="text-xs">
              {t('bookings.fromLabel')}
            </Label>
            <DatePicker id="bookings-from" value={fromInput} onChange={setFromInput} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="bookings-to" className="text-xs">
              {t('bookings.toLabel')}
            </Label>
            <DatePicker id="bookings-to" value={toInput} onChange={setToInput} />
          </div>
          <Button type="submit" variant="outline">
            {t('common.apply')}
          </Button>
        </form>
      </div>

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
                  <TableHead>{t('bookings.colScheduled')}</TableHead>
                  <TableHead>{t('bookings.colPatient')}</TableHead>
                  <TableHead>{t('bookings.colProvider')}</TableHead>
                  <TableHead>{t('bookings.colService')}</TableHead>
                  <TableHead className="text-end">{t('bookings.colPrice')}</TableHead>
                  <TableHead>{t('bookings.colStatus')}</TableHead>
                  <TableHead>{t('bookings.colPayment')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      {t('bookings.empty')}
                    </TableCell>
                  </TableRow>
                )}
                {data.items.map((booking) => (
                  <TableRow
                    key={booking.id}
                    className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate(`/bookings/${booking.id}`)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/bookings/${booking.id}`) } }}
                  >
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(booking.scheduledAt)}
                    </TableCell>
                    <TableCell className="font-medium">{booking.patient?.fullName ?? '—'}</TableCell>
                    <TableCell>{booking.provider?.fullName ?? '—'}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {booking.catalog ? `${booking.catalog.code} · ${booking.catalog.nameAr}` : '—'}
                    </TableCell>
                    <TableCell className="text-end font-medium" dir="ltr">
                      {formatEgp(booking.price)}
                    </TableCell>
                    <TableCell>
                      <BookingStatusBadge status={booking.status} />
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={booking.paymentStatus} />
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
