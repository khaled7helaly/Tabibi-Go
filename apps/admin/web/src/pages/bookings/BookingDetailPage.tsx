/**
 * src/pages/bookings/BookingDetailPage.tsx
 * ------------------------------------------------------------------
 * GET /bookings/:id — everything the admin needs to follow one booking,
 * read only. Privacy: no address, phones masked, nothing about health. The
 * commission entry (when the booking completed) shows the rate, the booking
 * price and the ledger effect on the provider's balance.
 */

import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { useVtNavigate } from '@/lib/useVtNavigate'

import { BookingSourceBadge, BookingStatusBadge, PaymentStatusBadge } from '@/components/bookings/booking-badges'
import { LoadErrorCard } from '@/components/data/list-helpers'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useGetBookingQuery } from '@/features/bookings/bookingsApi'
import { formatDateTime, formatEgp, formatNumber, formatPiastres, formatSignedPiastres } from '@/lib/format'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-end text-sm">{children}</span>
    </div>
  )
}

export function BookingDetailPage() {
  const navigate = useVtNavigate()
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const { data: booking, isLoading, isError, refetch } = useGetBookingQuery(id)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link to="/bookings" onClick={(e) => { e.preventDefault(); navigate('/bookings') }}>{t('bookings.backToList')}</Link>
        </Button>
        <h1 className="text-2xl font-semibold">{t('bookings.detailTitle')}</h1>
        {booking && <BookingStatusBadge status={booking.status} />}
      </div>

      {isError && <LoadErrorCard onRetry={() => void refetch()} />}

      {isLoading && (
        <Card aria-busy="true">
          <CardContent className="p-6">
            <div className="h-40 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      )}

      {booking && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('bookings.sectionMain')}</CardTitle>
            </CardHeader>
            <CardContent className="divide-y">
              <Row label={t('bookings.colScheduled')}>{formatDateTime(booking.scheduledAt)}</Row>
              <Row label={t('bookings.duration')}>
                {t('bookings.minutes', { count: formatNumber(booking.durationMinutes) })}
              </Row>
              <Row label={t('bookings.colPrice')}>
                <span dir="ltr">{formatEgp(booking.price)}</span>
              </Row>
              <Row label={t('bookings.colPayment')}>
                <span className="flex items-center gap-2">
                  <PaymentStatusBadge status={booking.paymentStatus} />
                  <span className="text-muted-foreground">{t(`bookings.method.${booking.paymentMethod}`)}</span>
                </span>
              </Row>
              <Row label={t('bookings.deliveryMode')}>{t(`bookings.mode.${booking.deliveryMode}`)}</Row>
              <Row label={t('bookings.sourceField')}>
                <BookingSourceBadge source={booking.source} />
              </Row>
              <Row label={t('bookings.createdAt')}>{formatDateTime(booking.createdAt)}</Row>
              {booking.completedAt && (
                <Row label={t('bookings.completedAt')}>{formatDateTime(booking.completedAt)}</Row>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('bookings.sectionPeople')}</CardTitle>
            </CardHeader>
            <CardContent className="divide-y">
              <Row label={t('bookings.colPatient')}>
                {booking.patient ? (
                  <>
                    {booking.patient.fullName ?? '—'}
                    <span className="block text-xs text-muted-foreground" dir="ltr">
                      {booking.patient.phoneMasked ?? ''}
                    </span>
                  </>
                ) : (
                  '—'
                )}
              </Row>
              <Row label={t('bookings.colProvider')}>
                {booking.provider ? (
                  <>
                    {booking.provider.fullName ?? '—'}
                    <span className="block text-xs text-muted-foreground" dir="ltr">
                      {booking.provider.phoneMasked ?? ''}
                    </span>
                  </>
                ) : (
                  '—'
                )}
              </Row>
              <Row label={t('bookings.colService')}>
                {booking.catalog ? `${booking.catalog.code} · ${booking.catalog.nameAr}` : '—'}
              </Row>
              {booking.service && <Row label={t('bookings.cardTitle')}>{booking.service.titleAr}</Row>}
            </CardContent>
          </Card>

          {(booking.cancelledBy || booking.rejectionReason || booking.proposedScheduledAt) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('bookings.sectionOutcome')}</CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                {booking.cancelledBy && (
                  <Row label={t('bookings.cancelledBy')}>
                    {t(`bookings.by.${booking.cancelledBy}`)}
                    {booking.cancelReason && (
                      <span className="block text-xs text-muted-foreground">{booking.cancelReason}</span>
                    )}
                  </Row>
                )}
                {booking.rejectionReason && (
                  <Row label={t('bookings.rejectionReason')}>{booking.rejectionReason}</Row>
                )}
                {booking.proposedScheduledAt && (
                  <Row label={t('bookings.proposedAt')}>
                    {formatDateTime(booking.proposedScheduledAt)}
                    {booking.proposalExpiresAt && (
                      <span className="block text-xs text-muted-foreground">
                        {t('bookings.proposalExpires', { date: formatDateTime(booking.proposalExpiresAt) })}
                      </span>
                    )}
                  </Row>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('bookings.sectionFollowup')}</CardTitle>
            </CardHeader>
            <CardContent className="divide-y">
              <Row label={t('bookings.reminderOne')}>
                {booking.reminderOneSentAt ? formatDateTime(booking.reminderOneSentAt) : t('bookings.notSent')}
              </Row>
              <Row label={t('bookings.reminderTwo')}>
                {booking.reminderTwoSentAt ? formatDateTime(booking.reminderTwoSentAt) : t('bookings.notSent')}
              </Row>
            </CardContent>
          </Card>

          {booking.commissionEntry && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('bookings.sectionCommission')}</CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                <Row label={t('bookings.commissionRate')}>
                  {booking.commissionEntry.rate !== null
                    ? `${formatNumber(booking.commissionEntry.rate * 100)}%`
                    : '—'}
                </Row>
                <Row label={t('bookings.commissionAmount')}>
                  <span dir="ltr">{formatSignedPiastres(booking.commissionEntry.amount)}</span>
                </Row>
                <Row label={t('bookings.commissionBalanceAfter')}>
                  <span dir="ltr">{formatPiastres(booking.commissionEntry.balanceAfter)}</span>
                </Row>
                <Row label={t('bookings.commissionAt')}>
                  {formatDateTime(booking.commissionEntry.createdAt)}
                </Row>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('bookings.sectionIds')}</CardTitle>
            </CardHeader>
            <CardContent className="divide-y">
              <Row label={t('bookings.idBooking')}>
                <span className="font-mono text-xs" dir="ltr">{booking.id}</span>
              </Row>
              {booking.requestId && (
                <Row label={t('bookings.idRequest')}>
                  <span className="font-mono text-xs" dir="ltr">{booking.requestId}</span>
                </Row>
              )}
              {booking.offerId && (
                <Row label={t('bookings.idOffer')}>
                  <span className="font-mono text-xs" dir="ltr">{booking.offerId}</span>
                </Row>
              )}
              {booking.serviceId && (
                <Row label={t('bookings.idService')}>
                  <span className="font-mono text-xs" dir="ltr">{booking.serviceId}</span>
                </Row>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
