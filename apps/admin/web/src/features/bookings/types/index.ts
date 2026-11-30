/**
 * src/features/bookings/types/index.ts
 * ------------------------------------------------------------------
 * Types for Bookings API responses matching the backend contracts.
 * Read-only monitoring of bookings (no admin cancel/refund).
 * Prices in EGP, amounts in piastres where applicable.
 */

// ---------------------------------------------------------------------------
// Booking Types
// ---------------------------------------------------------------------------

export type BookingSource = 'service' | 'request'
export type BookingStatus =
  | 'pending_provider'
  | 'confirmed'
  | 'upcoming'
  | 'in_progress'
  | 'completed'
  | 'rated'
  | 'provider_rejected'
  | 'cancelled'

export type PaymentMethod = 'cash'
export type PaymentStatus = 'unpaid' | 'paid_cash'
export type CancelledBy = 'patient' | 'provider' | 'system'

export type DeliveryMode = 'home_visit'

export interface BookingListItem {
  id: string
  status: BookingStatus
  source: BookingSource
  scheduledAt: string // ISO date
  durationMinutes: number
  price: number // EGP
  paymentStatus: PaymentStatus
  createdAt: string
  completedAt: string | null
  cancelledBy: CancelledBy | null
  patient: {
    id: string
    fullName: string | null
  } | null
  provider: {
    id: string
    fullName: string | null
  } | null
  catalog: {
    id: string
    code: string
    nameAr: string
  } | null
  commissionEntry: {
    amount: number // piastres (negative = taken from provider)
    balanceAfter: number // piastres
    rate: number | null
    bookingPrice: number | null // EGP
    createdAt: string
  } | null
}

export interface BookingsListResponse {
  status: 'success'
  results: number
  total: number
  page: number
  data: {
    bookings: BookingListItem[]
  }
}

export interface BookingDetail extends BookingListItem {
  deliveryMode: DeliveryMode
  paymentMethod: PaymentMethod
  cancelReason: string | null
  rejectionReason: string | null
  proposedScheduledAt: string | null
  proposalExpiresAt: string | null
  reminderOneSentAt: string | null
  reminderTwoSentAt: string | null
  serviceId: string | null
  requestId: string | null
  offerId: string | null
  service: {
    id: string
    titleAr: string
  } | null
  patient: BookingListItem['patient'] & {
    phoneMasked: string | null
  } | null
  provider: BookingListItem['provider'] & {
    phoneMasked: string | null
  } | null
  commissionEntry: {
    amount: number // piastres (negative = taken from provider)
    balanceAfter: number // piastres
    rate: number | null
    bookingPrice: number | null // EGP
    createdAt: string
  } | null
}

export interface BookingDetailResponse {
  status: 'success'
  data: {
    booking: BookingDetail
  }
}

// ---------------------------------------------------------------------------
// Query Parameter Types
// ---------------------------------------------------------------------------

export interface BookingsQueryParams {
  page?: number
  limit?: number
  status?: BookingStatus | 'all'
  source?: BookingSource
  paymentStatus?: PaymentStatus
  providerId?: string
  patientId?: string
  catalogId?: string
  from?: string // YYYY-MM-DD (Cairo date)
  to?: string // YYYY-MM-DD (Cairo date)
  sort?: 'created_desc' | 'scheduled_asc' | 'scheduled_desc'
}

// ---------------------------------------------------------------------------
// Status Label/Badge Helpers
// ---------------------------------------------------------------------------

export const getBookingStatusLabel = (status: BookingStatus): string => {
  switch (status) {
    case 'pending_provider':
      return 'Awaiting Provider'
    case 'confirmed':
      return 'Confirmed'
    case 'upcoming':
      return 'Upcoming'
    case 'in_progress':
      return 'In Progress'
    case 'completed':
      return 'Completed'
    case 'rated':
      return 'Rated'
    case 'provider_rejected':
      return 'Rejected by Provider'
    case 'cancelled':
      return 'Cancelled'
    default:
      return status
  }
}

export const getBookingStatusBadgeClass = (status: BookingStatus): string => {
  switch (status) {
    case 'pending_provider':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
    case 'confirmed':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
    case 'upcoming':
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400'
    case 'in_progress':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400'
    case 'completed':
    case 'rated':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
    case 'provider_rejected':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
    case 'cancelled':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400'
  }
}

export const getPaymentStatusLabel = (status: PaymentStatus): string => {
  switch (status) {
    case 'unpaid':
      return 'Unpaid'
    case 'paid_cash':
      return 'Paid (Cash)'
    default:
      return status
  }
}

export const getPaymentStatusBadgeClass = (status: PaymentStatus): string => {
  switch (status) {
    case 'unpaid':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
    case 'paid_cash':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-400'
  }
}

export const getBookingSourceLabel = (source: BookingSource): string => {
  switch (source) {
    case 'service':
      return 'Service'
    case 'request':
      return 'Request'
    default:
      return source
  }
}

export const getCancelledByLabel = (cancelledBy: CancelledBy | null): string => {
  if (!cancelledBy) return '—'
  switch (cancelledBy) {
    case 'patient':
      return 'Patient'
    case 'provider':
      return 'Provider'
    case 'system':
      return 'System'
    default:
      return cancelledBy
  }
}