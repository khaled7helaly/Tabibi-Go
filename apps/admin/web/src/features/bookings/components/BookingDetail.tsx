/**
 * src/features/bookings/components/BookingDetail.tsx
 * ------------------------------------------------------------------
 * Detailed view of a single booking with all information.
 * Read-only - no admin actions on bookings.
 */

'use client'

import { X, Calendar, Clock, User, CreditCard, Phone, AlertCircle, CheckCircle, XCircle, type LucideIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { formatDate, formatPiastres, formatDateTimeFull } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { BookingDetail } from '../types'
import {
  getBookingStatusLabel,
  getBookingStatusBadgeClass,
  getPaymentStatusLabel,
  getPaymentStatusBadgeClass,
  getBookingSourceLabel,
  getCancelledByLabel,
  type BookingStatus,
} from '../types'

interface BookingDetailDialogProps {
  booking: BookingDetail | null
  onClose: () => void
}

const statusIcons: Record<BookingStatus, typeof Calendar> = {
  pending_provider: Clock,
  confirmed: CheckCircle,
  upcoming: Calendar,
  in_progress: AlertCircle,
  completed: CheckCircle,
  rated: CheckCircle,
  provider_rejected: XCircle,
  cancelled: XCircle,
}

export function BookingDetailDialog({ booking, onClose }: BookingDetailDialogProps) {
  if (!booking) return null

  const StatusIcon = statusIcons[booking.status] || Calendar

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-background rounded-lg border shadow-lg">
        <Card className="m-4 border-none shadow-none">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-xl">Booking Details</CardTitle>
              <CardDescription>Booking ID: <span className="font-mono">{booking.id}</span></CardDescription>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
              <X className="h-5 w-5" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Status Header */}
            <div className="flex flex-wrap items-center gap-4 p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-3 p-3 bg-background rounded-lg border">
                <StatusIcon className="h-8 w-8 text-primary" />
                <div>
                  <div className="text-sm text-muted-foreground">Status</div>
                  <Badge className={getBookingStatusBadgeClass(booking.status)}>{getBookingStatusLabel(booking.status)}</Badge>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-background rounded-lg border">
                <CreditCard className="h-8 w-8 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">Source</div>
                  <Badge variant="outline">{getBookingSourceLabel(booking.source)}</Badge>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-background rounded-lg border">
                <Calendar className="h-8 w-8 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">Payment</div>
                  <Badge className={getPaymentStatusBadgeClass(booking.paymentStatus)}>
                    {getPaymentStatusLabel(booking.paymentStatus)}
                  </Badge>
                </div>
              </div>
            </div>

            <Separator />

            {/* Core Info Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <InfoCard icon={Calendar} label="Scheduled" value={formatDate(booking.scheduledAt, { hour: '2-digit', minute: '2-digit' })} />
              <InfoCard icon={Clock} label="Duration" value={`${booking.durationMinutes} minutes`} />
              <InfoCard icon={CreditCard} label="Price" value={`${booking.price.toLocaleString()} EGP`} />
              <InfoCard icon={Calendar} label="Created" value={formatDate(booking.createdAt, { hour: '2-digit', minute: '2-digit' })} />
              {booking.completedAt && (
                <InfoCard icon={CheckCircle} label="Completed" value={formatDateTimeFull(booking.completedAt)} />
              )}
              {booking.cancelledBy && (
                <InfoCard
                  icon={XCircle}
                  label="Cancelled By"
                  value={getCancelledByLabel(booking.cancelledBy)}
                  className="text-destructive"
                />
              )}
            </div>

            <Separator />

            {/* Patient Section */}
            <SectionCard title="Patient" icon={User}>
              <div className="grid gap-3 md:grid-cols-2">
                <DetailRow label="Name" value={booking.patient?.fullName || '—'} />
                {booking.patient?.phoneMasked && (
                  <DetailRow label="Phone" value={booking.patient.phoneMasked} icon={Phone} />
                )}
                <DetailRow label="ID" value={booking.patient?.id || '—'} className="font-mono text-sm" />
              </div>
            </SectionCard>

            {/* Provider Section */}
            <SectionCard title="Provider" icon={User}>
              <div className="grid gap-3 md:grid-cols-2">
                <DetailRow label="Name" value={booking.provider?.fullName || '—'} />
                {booking.provider?.phoneMasked && (
                  <DetailRow label="Phone" value={booking.provider.phoneMasked} icon={Phone} />
                )}
                <DetailRow label="ID" value={booking.provider?.id || '—'} className="font-mono text-sm" />
              </div>
            </SectionCard>

            {/* Service Section */}
            <SectionCard title="Service" icon={CreditCard}>
              <div className="grid gap-3 md:grid-cols-2">
                <DetailRow label="Catalog" value={booking.catalog?.nameAr || booking.catalog?.code || '—'} />
                <DetailRow label="Code" value={booking.catalog?.code || '—'} className="font-mono" />
                {booking.service && (
                  <DetailRow label="Service Title" value={booking.service.titleAr} />
                )}
                <DetailRow label="Catalog ID" value={booking.catalog?.id || '—'} className="font-mono text-sm" />
              </div>
            </SectionCard>

            {/* Booking Details */}
            <SectionCard title="Booking Details" icon={Calendar}>
              <div className="grid gap-3 md:grid-cols-2">
                <DetailRow label="Delivery Mode" value={booking.deliveryMode} />
                <DetailRow label="Payment Method" value={booking.paymentMethod} />
                {booking.proposedScheduledAt && (
                  <DetailRow label="Proposed Time" value={formatDateTimeFull(booking.proposedScheduledAt)} />
                )}
                {booking.proposalExpiresAt && (
                  <DetailRow label="Proposal Expires" value={formatDateTimeFull(booking.proposalExpiresAt)} />
                )}
                {booking.reminderOneSentAt && (
                  <DetailRow label="Reminder 1 Sent" value={formatDateTimeFull(booking.reminderOneSentAt)} />
                )}
                {booking.reminderTwoSentAt && (
                  <DetailRow label="Reminder 2 Sent" value={formatDateTimeFull(booking.reminderTwoSentAt)} />
                )}
              </div>
            </SectionCard>

            {/* Commission Entry */}
            {booking.commissionEntry && (
              <SectionCard title="Commission Entry" icon={CreditCard}>
                <div className="grid gap-3 md:grid-cols-2">
                  <DetailRow label="Amount" value={formatPiastres(booking.commissionEntry.amount)} className="text-destructive" />
                  <DetailRow label="Balance After" value={formatPiastres(booking.commissionEntry.balanceAfter)} />
                  <DetailRow label="Rate" value={`${(booking.commissionEntry.rate ?? 0) * 100}%`} />
                  <DetailRow label="Booking Price" value={`${(booking.commissionEntry.bookingPrice ?? 0).toLocaleString()} EGP`} />
                  <DetailRow label="Created" value={formatDateTimeFull(booking.commissionEntry.createdAt)} />
                </div>
              </SectionCard>
            )}

            {/* Rejection/Cancellation Reasons */}
            {(booking.cancelReason || booking.rejectionReason) && (
              <SectionCard title="Notes" icon={AlertCircle} variant="destructive">
                {booking.cancelReason && (
                  <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                    <p className="font-medium text-destructive mb-1">Cancellation Reason</p>
                    <p className="text-sm">{booking.cancelReason}</p>
                    <p className="text-xs text-muted-foreground mt-1">Cancelled by {getCancelledByLabel(booking.cancelledBy)}</p>
                  </div>
                )}
                {booking.rejectionReason && (
                  <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                    <p className="font-medium text-destructive mb-1">Rejection Reason</p>
                    <p className="text-sm">{booking.rejectionReason}</p>
                  </div>
                )}
              </SectionCard>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// Helper Components
interface InfoCardProps {
  icon: LucideIcon
  label: string
  value: string
  className?: string
}

function InfoCard({ icon: Icon, label, value, className }: InfoCardProps) {
  return (
    <div className="p-3 bg-muted/30 rounded-lg">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
        <Icon className="h-4 w-4" />
        <span>{label}</span>
      </div>
      <div className={cn('font-medium', className)}>{value}</div>
    </div>
  )
}

interface SectionCardProps {
  title: string
  icon: LucideIcon
  children: React.ReactNode
  variant?: 'default' | 'destructive'
}

function SectionCard({ title, icon: Icon, children, variant = 'default' }: SectionCardProps) {
  const borderColor = variant === 'destructive' ? 'border-destructive/20' : 'border-border'
  const bgColor = variant === 'destructive' ? 'bg-destructive/5' : 'bg-card'

  return (
    <Card className={`${bgColor} ${borderColor}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="h-5 w-5" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

interface DetailRowProps {
  label: string
  value: string
  icon?: LucideIcon
  className?: string
}

function DetailRow({ label, value, icon: Icon, className }: DetailRowProps) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className={cn('font-medium', className)}>
        {Icon ? <span className="flex items-center gap-1"><Icon className="h-4 w-4" />{value}</span> : value}
      </div>
    </div>
  )
}