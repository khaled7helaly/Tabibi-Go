/**
 * src/features/dashboard/dashboardApi.ts
 * ------------------------------------------------------------------
 * RTK Query endpoints for GET /api/v1/dashboard.
 *
 * The backend builds the dashboard per staff member (services/dashboardService.js):
 * a section appears ONLY when the staff may see it, and a section that failed to
 * load answers { unavailable: true } instead of failing the whole page. Both cases
 * are represented in the types below — never assume a section is present.
 */

import { baseApi } from '@/store/baseApi'

// ------------------------------------------------------------------
// Section payloads (one per backend section key)
// ------------------------------------------------------------------

export interface ProvidersSection {
  applications: {
    submitted: number
    under_review: number
    interview_required: number
    approved: number
    rejected: number
  }
  pendingDocuments: number
  oldestWaitingSubmittedAt: string | null
}

export interface AssessmentItem {
  kind: 'interview' | 'exam'
  id: string
  applicationId: string
  providerName: string | null
  scheduledAt: string
  type: 'online' | 'offline'
}

export interface AssessmentsSection {
  upcoming: AssessmentItem[]
  overdue: number
}

export interface PatientsSection {
  pendingVerifications: number
  oldestPendingAt: string | null
  verifiedTotal: number
  rejectedTotal: number
}

export interface ServiceExamItem {
  id: string
  serviceAccessId: string
  providerName: string | null
  serviceName: string | null
  scheduledAt: string
  type: 'online' | 'offline'
}

export interface ServicesSection {
  catalogActive: number
  catalogInactive: number
  accessOpen: { requested: number; inAssessment: number }
  oldestOpenRequestedAt: string | null
  approvedTotal: number
  publishedCards: number
  upcomingExams: ServiceExamItem[]
  overdueExams: number
}

export interface BalanceSection {
  pendingTopups: number
  oldestPendingTopupAt: string | null
  pendingTopupsAmount: number
  providersZeroOrNegative: number
}

export interface CommissionSection {
  rate: number
  percent: number
}

export interface BookingsSection {
  open: {
    pending_provider: number
    confirmed: number
    upcoming: number
    in_progress: number
  }
  completedLast7Days: number
  cancelledLast7Days: number
  staleOpen: number
}

export interface StaffSection {
  total: number
  active: number
  byRole: { owner: number; 'super-admin': number; admin: number }
}

export interface OperationLogItem {
  action: string
  targetModel: string | null
  target: string | null
  createdAt: string
  actor: { name: string; role: string } | null
}

export interface OperationsSection {
  latest: OperationLogItem[]
}

/** A section that failed to load answers { unavailable: true }. */
export interface UnavailableSection {
  unavailable: true
}

export type MaybeSection<T> = T | UnavailableSection

export function isUnavailable<T extends object>(
  section: MaybeSection<T> | undefined,
): section is UnavailableSection {
  return typeof section === 'object' && section !== null && 'unavailable' in section
}

export interface DashboardSections {
  providers?: MaybeSection<ProvidersSection>
  assessments?: MaybeSection<AssessmentsSection>
  patients?: MaybeSection<PatientsSection>
  services?: MaybeSection<ServicesSection>
  balance?: MaybeSection<BalanceSection>
  commission?: MaybeSection<CommissionSection>
  bookings?: MaybeSection<BookingsSection>
  staff?: MaybeSection<StaffSection>
  operations?: MaybeSection<OperationsSection>
}

export interface DashboardData {
  generatedAt: string
  sections: DashboardSections
}

interface DashboardResponse {
  status: string
  data: DashboardData
}

// ------------------------------------------------------------------
// Endpoint
// ------------------------------------------------------------------

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getDashboard: build.query<DashboardData, void>({
      query: () => '/dashboard',
      transformResponse: (response: DashboardResponse) => response.data,
      providesTags: ['Dashboard'],
    }),
  }),
})

export const { useGetDashboardQuery } = dashboardApi
