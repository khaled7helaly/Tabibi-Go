/**
 * src/features/providers/providersApi.ts
 * ------------------------------------------------------------------
 * RTK Query endpoints for Provider applications (Admin API /provider-applications)
 * and the Professions reference list (/professions, any staff can read).
 *
 * Application lifecycle (SCHEMA.md 5.1): submitted -> under_review ->
 * interview_required -> approved | rejected. Drafts never reach the Admin API.
 * Review actions need the 'providers' permission and never re-ask the password.
 * A failed interview rejects the application in one transaction (assessmentService).
 * Every mutating call can answer 409 CHANGED_MEANWHILE when a second admin acted
 * first; the pages toast the server's message and refetch.
 * Shapes mirror services/providerApplicationService.js, verificationService.js
 * and assessmentService.js. Note: the API sends raw documents, so ids are `_id`.
 */

import { baseApi } from '@/store/baseApi'

// ------------------------------------------------------------------
// Enums (constants/schema.js)
// ------------------------------------------------------------------

export type ApplicationStatus = 'submitted' | 'under_review' | 'interview_required' | 'approved' | 'rejected'
export type DocumentStatus = 'pending' | 'approved' | 'rejected'
export type AssessmentStatus = 'scheduled' | 'completed' | 'cancelled' | 'rescheduled'
export type AssessmentResult = 'pending' | 'passed' | 'failed'
export type AssessmentType = 'online' | 'offline'
export type VerificationStageState = 'verified' | 'pending' | 'rejected'
export type AccessStatus = 'requested' | 'in_assessment' | 'approved' | 'rejected' | 'revoked'

export interface Reviewer {
  name: string
  email: string
  role: string
}

export interface Profession {
  _id: string
  code: string
  nameAr: string
  nameEn: string
  requiredDocumentTypes: string[]
  isActive: boolean
}

// ------------------------------------------------------------------
// Queue item: GET /provider-applications (raw application + computed review)
// ------------------------------------------------------------------

export interface ApplicationListItem {
  _id: string
  providerId: {
    _id: string
    fullName: string | null
    photoUrl: string | null
    professionId: string | null
    userId: { phone: string; email: string; phoneVerified: boolean; isActive: boolean } | null
  } | null
  professionId: string | null
  status: ApplicationStatus
  submittedAt: string | null
  reviewedAt: string | null
  reviewedBy: Reviewer | null
  createdAt: string
  verification: {
    identity: VerificationStageState
    license: VerificationStageState
    experience: VerificationStageState
    skills: VerificationStageState
  }
  readyToApprove: boolean
}

// ------------------------------------------------------------------
// Detail: GET /provider-applications/:id
// ------------------------------------------------------------------

export interface ProviderDocumentItem {
  _id: string
  applicationId: string
  providerId: string
  documentType: string
  fileUrl: string
  fileName: string
  status: DocumentStatus
  rejectionReason?: string
  reviewedAt?: string
  reviewedBy?: Reviewer | null
  createdAt: string
}

export interface AssessmentItem {
  _id: string
  applicationId: string
  scheduledAt: string
  meetingUrl?: string
  location?: string
  description?: string
  status: AssessmentStatus
  result: AssessmentResult
  notes?: string
  reviewedBy?: Reviewer | null
  createdAt: string
  updatedAt: string
}

export interface InterviewItem extends AssessmentItem {
  interviewType: AssessmentType
}

export interface PracticalExamItem extends AssessmentItem {
  examType: AssessmentType
}

export interface RequiredDocumentLine {
  documentType: string
  label: string
  state: 'approved' | 'pending' | 'rejected' | 'missing'
}

export interface ServiceAccessLine {
  id: string
  status: AccessStatus
  requestedAt: string
  reviewedAt: string | null
  revokedAt: string | null
  catalog: { id: string; code: string; nameAr: string } | null
}

export interface ApplicationDetail {
  application: ApplicationListItem & {
    licenseNumber?: string
    licenseExpiry?: string
    rejectionReason?: string
    providerId: (ApplicationListItem['providerId'] & object) | null
  }
  profession: {
    id: string
    code: string
    nameAr: string
    nameEn: string
    requiredDocumentTypes: string[]
  } | null
  requiredDocuments: RequiredDocumentLine[]
  verification: ApplicationListItem['verification']
  blockers: string[]
  documents: ProviderDocumentItem[]
  interviews: InterviewItem[]
  practicalExams: PracticalExamItem[]
  serviceAccesses: ServiceAccessLine[]
  serviceAccessCounts: Record<AccessStatus, number>
}

// ------------------------------------------------------------------
// Payloads
// ------------------------------------------------------------------

export interface SchedulePayload {
  scheduledAt: string
  description?: string
  meetingUrl?: string
  location?: string
}

export interface AssessmentUpdatePayload {
  status?: 'completed' | 'cancelled'
  result?: 'passed' | 'failed'
  notes?: string
}

// ------------------------------------------------------------------
// Endpoints
// ------------------------------------------------------------------

export interface ApplicationsQuery {
  status?: ApplicationStatus | 'all'
  professionId?: string
  page?: number
  limit?: number
}

const APPLICATION_TAGS = (_result: unknown, _error: unknown, id: string) =>
  [
    { type: 'ProviderApplication' as const, id },
    { type: 'ProviderApplication' as const, id: 'LIST' },
    { type: 'ProviderDocument' as const, id: 'LIST' },
    { type: 'Assessment' as const, id: 'LIST' },
    'Dashboard' as const,
    'AuditLog' as const,
  ]

export const providersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getProfessions: build.query<Profession[], void>({
      query: () => ({ url: '/professions', params: { active: 'all' } }),
      transformResponse: (response: { status: string; data: { professions: Profession[] } }) =>
        response.data.professions,
      providesTags: [{ type: 'Profession', id: 'LIST' }],
    }),

    getApplications: build.query<{ items: ApplicationListItem[]; total: number; page: number }, ApplicationsQuery>({
      query: ({ status = 'all', professionId, page = 1, limit = 20 }) => ({
        url: '/provider-applications',
        params: {
          status,
          page,
          limit,
          ...(professionId && professionId !== 'all' ? { professionId } : {}),
        },
      }),
      transformResponse: (response: {
        status: string
        total: number
        page: number
        data: { applications: ApplicationListItem[] }
      }) => ({ items: response.data.applications, total: response.total, page: response.page }),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((item) => ({ type: 'ProviderApplication' as const, id: item._id })),
              { type: 'ProviderApplication', id: 'LIST' },
            ]
          : [{ type: 'ProviderApplication', id: 'LIST' }],
    }),

    getApplication: build.query<ApplicationDetail, string>({
      query: (id) => `/provider-applications/${id}`,
      transformResponse: (response: { status: string; data: ApplicationDetail }) => response.data,
      providesTags: (_result, _error, id) => [{ type: 'ProviderApplication', id }],
    }),

    startReview: build.mutation<unknown, string>({
      query: (id) => ({ url: `/provider-applications/${id}/start-review`, method: 'PATCH' }),
      invalidatesTags: APPLICATION_TAGS,
    }),

    requireInterview: build.mutation<unknown, string>({
      query: (id) => ({ url: `/provider-applications/${id}/require-interview`, method: 'PATCH' }),
      invalidatesTags: APPLICATION_TAGS,
    }),

    approveApplication: build.mutation<unknown, string>({
      query: (id) => ({ url: `/provider-applications/${id}/approve`, method: 'PATCH' }),
      invalidatesTags: APPLICATION_TAGS,
    }),

    rejectApplication: build.mutation<unknown, { id: string; rejectionReason: string }>({
      query: ({ id, rejectionReason }) => ({
        url: `/provider-applications/${id}/reject`,
        method: 'PATCH',
        body: { rejectionReason },
      }),
      invalidatesTags: (_r, _e, { id }) => APPLICATION_TAGS(_r, _e, id),
    }),

    approveDocument: build.mutation<unknown, { id: string; docId: string }>({
      query: ({ id, docId }) => ({
        url: `/provider-applications/${id}/documents/${docId}/approve`,
        method: 'PATCH',
      }),
      invalidatesTags: (_r, _e, { id }) => APPLICATION_TAGS(_r, _e, id),
    }),

    rejectDocument: build.mutation<unknown, { id: string; docId: string; rejectionReason: string }>({
      query: ({ id, docId, rejectionReason }) => ({
        url: `/provider-applications/${id}/documents/${docId}/reject`,
        method: 'PATCH',
        body: { rejectionReason },
      }),
      invalidatesTags: (_r, _e, { id }) => APPLICATION_TAGS(_r, _e, id),
    }),

    scheduleInterview: build.mutation<unknown, { id: string; payload: SchedulePayload & { interviewType: AssessmentType } }>({
      query: ({ id, payload }) => ({ url: `/provider-applications/${id}/interviews`, method: 'POST', body: payload }),
      invalidatesTags: (_r, _e, { id }) => APPLICATION_TAGS(_r, _e, id),
    }),

    updateInterview: build.mutation<unknown, { id: string; itemId: string; payload: AssessmentUpdatePayload }>({
      query: ({ id, itemId, payload }) => ({
        url: `/provider-applications/${id}/interviews/${itemId}`,
        method: 'PATCH',
        body: payload,
      }),
      invalidatesTags: (_r, _e, { id }) => APPLICATION_TAGS(_r, _e, id),
    }),

    rescheduleInterview: build.mutation<unknown, { id: string; itemId: string; payload: Partial<SchedulePayload> }>({
      query: ({ id, itemId, payload }) => ({
        url: `/provider-applications/${id}/interviews/${itemId}/reschedule`,
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: (_r, _e, { id }) => APPLICATION_TAGS(_r, _e, id),
    }),

    scheduleExam: build.mutation<unknown, { id: string; payload: SchedulePayload & { examType: AssessmentType } }>({
      query: ({ id, payload }) => ({ url: `/provider-applications/${id}/exams`, method: 'POST', body: payload }),
      invalidatesTags: (_r, _e, { id }) => APPLICATION_TAGS(_r, _e, id),
    }),

    updateExam: build.mutation<unknown, { id: string; itemId: string; payload: AssessmentUpdatePayload }>({
      query: ({ id, itemId, payload }) => ({
        url: `/provider-applications/${id}/exams/${itemId}`,
        method: 'PATCH',
        body: payload,
      }),
      invalidatesTags: (_r, _e, { id }) => APPLICATION_TAGS(_r, _e, id),
    }),

    rescheduleExam: build.mutation<unknown, { id: string; itemId: string; payload: Partial<SchedulePayload> }>({
      query: ({ id, itemId, payload }) => ({
        url: `/provider-applications/${id}/exams/${itemId}/reschedule`,
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: (_r, _e, { id }) => APPLICATION_TAGS(_r, _e, id),
    }),
  }),
})

export const {
  useGetProfessionsQuery,
  useGetApplicationsQuery,
  useGetApplicationQuery,
  useStartReviewMutation,
  useRequireInterviewMutation,
  useApproveApplicationMutation,
  useRejectApplicationMutation,
  useApproveDocumentMutation,
  useRejectDocumentMutation,
  useScheduleInterviewMutation,
  useUpdateInterviewMutation,
  useRescheduleInterviewMutation,
  useScheduleExamMutation,
  useUpdateExamMutation,
  useRescheduleExamMutation,
} = providersApi
