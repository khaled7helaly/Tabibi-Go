// The admin reports (Admin API /reports, read only). Ranges are Egypt dates
// (YYYY-MM-DD, from and to both whole days, at most 366; groupBy day up to 92
// days, else month). Money: *Piastres fields are integer piastres, *Egp are
// EGP. Commission comes out positive (the platform's income).
import { baseApi } from '../../store/baseApi';
import type { BookingStatus } from '../bookings/bookingsApi';

export interface ReportRange {
  from: string;
  to: string;
}
export type GroupBy = 'day' | 'month';

export interface OverviewReport extends ReportRange {
  bookings: {
    created: number;
    byStatus: Record<BookingStatus, number>;
    completedValueEgp: number;
  };
  money: {
    commissionPiastres: number;
    topUps: { count: number; amountPiastres: number };
    adjustmentsNetPiastres: number;
  };
  people: { newPatients: number; newProviders: number; applicationsApproved: number };
  catalog: { activeCatalogItems: number; publishedCards: number };
}
export interface BookingsSeriesPoint {
  period: string;
  total: number;
  byStatus: Record<BookingStatus, number>;
}
export interface BookingsSeriesReport extends ReportRange {
  groupBy: GroupBy;
  series: BookingsSeriesPoint[];
}
export interface RevenuePoint {
  period: string;
  commissionPiastres: number;
  topUpsPiastres: number;
  adjustmentsNetPiastres: number;
  commissionCount: number;
}
export interface RevenueReport extends ReportRange {
  groupBy: GroupBy;
  series: RevenuePoint[];
  totals: {
    commissionPiastres: number;
    topUpsPiastres: number;
    adjustmentsNetPiastres: number;
    commissionCount: number;
  };
}
export interface TopServicesReport extends ReportRange {
  services: Array<{
    catalog: { id: string; code?: string; nameAr?: string; nameEn?: string };
    bookings: number;
    valueEgp: number;
  }>;
}
export interface TopProvidersReport extends ReportRange {
  providers: Array<{
    provider: { id: string; fullName: string | null };
    bookings: number;
    valueEgp: number;
  }>;
}

type Envelope<T> = { status: string; data: T };

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getReportOverview: build.query<OverviewReport, ReportRange>({
      query: ({ from, to }) => ({ url: '/reports/overview', params: { from, to } }),
      transformResponse: (res: Envelope<OverviewReport>) => res.data,
      providesTags: ['Report'],
    }),
    getReportBookings: build.query<BookingsSeriesReport, ReportRange & { groupBy: GroupBy }>({
      query: ({ from, to, groupBy }) => ({ url: '/reports/bookings', params: { from, to, groupBy } }),
      transformResponse: (res: Envelope<BookingsSeriesReport>) => res.data,
      providesTags: ['Report'],
    }),
    getReportRevenue: build.query<RevenueReport, ReportRange & { groupBy: GroupBy }>({
      query: ({ from, to, groupBy }) => ({ url: '/reports/revenue', params: { from, to, groupBy } }),
      transformResponse: (res: Envelope<RevenueReport>) => res.data,
      providesTags: ['Report'],
    }),
    getTopServices: build.query<TopServicesReport, ReportRange & { limit: number }>({
      query: ({ from, to, limit }) => ({ url: '/reports/top-services', params: { from, to, limit } }),
      transformResponse: (res: Envelope<TopServicesReport>) => res.data,
      providesTags: ['Report'],
    }),
    getTopProviders: build.query<TopProvidersReport, ReportRange & { limit: number }>({
      query: ({ from, to, limit }) => ({ url: '/reports/top-providers', params: { from, to, limit } }),
      transformResponse: (res: Envelope<TopProvidersReport>) => res.data,
      providesTags: ['Report'],
    }),
  }),
});

export const {
  useGetReportOverviewQuery,
  useGetReportBookingsQuery,
  useGetReportRevenueQuery,
  useGetTopServicesQuery,
  useGetTopProvidersQuery,
} = reportsApi;
