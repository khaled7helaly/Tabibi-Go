// The bookings monitor (Admin API /bookings, read only). The admin follows
// bookings; there is no admin cancel or refund. Privacy: no address, phones
// only masked, nothing about health. Price is EGP; the commission entry is
// piastres.
import { baseApi } from '../../store/baseApi';

export const BOOKING_STATUSES = [
  'pending_provider',
  'confirmed',
  'upcoming',
  'in_progress',
  'completed',
  'rated',
  'provider_rejected',
  'cancelled',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export const BOOKING_SOURCES = ['service', 'request'] as const;
export type BookingSource = (typeof BOOKING_SOURCES)[number];
export const PAYMENT_STATUSES = ['unpaid', 'paid_cash'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type BookingSort = 'created_desc' | 'scheduled_asc' | 'scheduled_desc';

export interface BookingListItem {
  id: string;
  status: BookingStatus;
  source: BookingSource;
  scheduledAt: string;
  durationMinutes: number;
  price: number; // EGP
  paymentStatus: PaymentStatus;
  createdAt: string;
  completedAt: string | null;
  cancelledBy: 'patient' | 'provider' | 'system' | null;
  patient: { id: string; fullName: string | null } | null;
  provider: { id: string; fullName: string | null } | null;
  catalog: { id: string; code: string; nameAr: string } | null;
}
export interface BookingDetail extends BookingListItem {
  deliveryMode: string;
  paymentMethod: string;
  cancelReason: string | null;
  rejectionReason: string | null;
  proposedScheduledAt: string | null;
  proposalExpiresAt: string | null;
  reminderOneSentAt: string | null;
  reminderTwoSentAt: string | null;
  serviceId: string | null;
  requestId: string | null;
  offerId: string | null;
  service: { id: string; titleAr: string } | null;
  patient: { id: string; fullName: string | null; phoneMasked: string | null } | null;
  provider: { id: string; fullName: string | null; phoneMasked: string | null } | null;
  commissionEntry: {
    amount: number; // piastres, negative
    balanceAfter: number;
    rate: number | null;
    bookingPrice: number | null; // EGP
    createdAt: string;
  } | null;
}
export interface BookingFilters {
  status: BookingStatus | 'all';
  source: BookingSource | 'all';
  paymentStatus: PaymentStatus | 'all';
  from: string; // YYYY-MM-DD Cairo, on scheduledAt
  to: string;
  sort: BookingSort;
  page: number;
}
interface BookingsPage {
  items: BookingListItem[];
  total: number;
  page: number;
}

export const bookingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBookings: build.query<BookingsPage, BookingFilters>({
      query: ({ status, source, paymentStatus, from, to, sort, page }) => ({
        url: '/bookings',
        params: {
          ...(status === 'all' ? {} : { status }),
          ...(source === 'all' ? {} : { source }),
          ...(paymentStatus === 'all' ? {} : { paymentStatus }),
          ...(from ? { from } : {}),
          ...(to ? { to } : {}),
          sort,
          page,
        },
      }),
      transformResponse: (res: {
        status: string;
        results: number;
        total: number;
        page: number;
        data: { bookings: BookingListItem[] };
      }) => ({ items: res.data.bookings, total: res.total, page: res.page }),
      providesTags: ['Booking'],
    }),
    getBooking: build.query<BookingDetail, string>({
      query: (id) => `/bookings/${id}`,
      transformResponse: (res: { status: string; data: { booking: BookingDetail } }) => res.data.booking,
      providesTags: ['Booking'],
    }),
  }),
});

export const { useGetBookingsQuery, useGetBookingQuery } = bookingsApi;
