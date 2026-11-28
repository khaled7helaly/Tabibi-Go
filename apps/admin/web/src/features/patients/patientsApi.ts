/**
 * src/features/patients/patientsApi.ts
 * ------------------------------------------------------------------
 * RTK Query endpoints for the Patients area of the Admin API:
 *   GET /patients                      read-only list (newest first)
 *   GET /patients/:id                  detail + last 5 verification submissions
 *   GET /patient-verifications         review queue (oldest first)
 *   GET /patient-verifications/:id     decision screen data (both photos)
 *   PATCH /patient-verifications/:id/approve | /reject
 * Shapes mirror services/patientService.js and services/patientVerificationService.js.
 * The API never sends health information or a full address; phones arrive masked.
 */

import { baseApi } from '@/store/baseApi'

// ------------------------------------------------------------------
// Shared types
// ------------------------------------------------------------------

export type IdentityStatus = 'none' | 'pending' | 'verified' | 'rejected'
export type Gender = 'male' | 'female'

export interface MaskedAccount {
  phoneMasked: string
  isActive: boolean
}

export interface PatientListItem {
  id: string
  fullName: string | null
  gender: Gender | null
  governorate: string | null
  identityStatus: IdentityStatus
  createdAt: string
  user: MaskedAccount | null
}

export interface PatientSubmission {
  id: string
  status: 'pending' | 'verified' | 'rejected'
  createdAt: string
}

export interface PatientDetail extends Omit<PatientListItem, 'governorate'> {
  dateOfBirth: string | null
  location: { governorate: string | null; area: string | null }
  verifications: PatientSubmission[]
}

export interface Reviewer {
  name: string
  email: string
  role: string
}

export interface VerificationListItem {
  id: string
  status: 'pending' | 'verified' | 'rejected'
  createdAt: string
  reviewedAt: string | null
  reviewedBy: Reviewer | null
  patient: {
    id: string
    fullName: string | null
    gender: Gender | null
    age: number | null
    governorate: string | null
  } | null
  totalSubmissions: number
}

export interface VerificationDetail {
  verification: {
    id: string
    status: 'pending' | 'verified' | 'rejected'
    idDocumentUrl: string
    selfieUrl: string
    rejectionReason: string | null
    createdAt: string
    reviewedAt: string | null
    reviewedBy: Reviewer | null
  }
  patient: {
    id: string
    fullName: string | null
    dateOfBirth: string | null
    gender: Gender | null
    location: { governorate: string | null; area: string | null }
    identityStatus: IdentityStatus
  } | null
  user: MaskedAccount | null
  history: {
    id: string
    status: 'pending' | 'verified' | 'rejected'
    rejectionReason: string | null
    createdAt: string
    reviewedAt: string | null
  }[]
}

export interface ListResult<T> {
  items: T[]
  total: number
  page: number
}

// ------------------------------------------------------------------
// API envelopes
// ------------------------------------------------------------------

interface ListResponse<K extends string, T> {
  status: string
  results: number
  total: number
  page: number
  data: Record<K, T[]>
}

// ------------------------------------------------------------------
// Endpoints
// ------------------------------------------------------------------

export interface PatientsQuery {
  identityStatus?: IdentityStatus | 'all'
  page?: number
  limit?: number
}

export interface VerificationsQuery {
  status?: 'pending' | 'verified' | 'rejected' | 'all'
  page?: number
  limit?: number
}

export const patientsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getPatients: build.query<ListResult<PatientListItem>, PatientsQuery>({
      query: (params) => ({ url: '/patients', params }),
      transformResponse: (response: ListResponse<'patients', PatientListItem>) => ({
        items: response.data.patients,
        total: response.total,
        page: response.page,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((item) => ({ type: 'Patient' as const, id: item.id })),
              { type: 'Patient', id: 'LIST' },
            ]
          : [{ type: 'Patient', id: 'LIST' }],
    }),

    getPatient: build.query<PatientDetail, string>({
      query: (id) => `/patients/${id}`,
      transformResponse: (response: { status: string; data: { patient: PatientDetail } }) =>
        response.data.patient,
      providesTags: (_result, _error, id) => [{ type: 'Patient', id }],
    }),

    getVerifications: build.query<ListResult<VerificationListItem>, VerificationsQuery>({
      query: (params) => ({ url: '/patient-verifications', params }),
      transformResponse: (response: ListResponse<'verifications', VerificationListItem>) => ({
        items: response.data.verifications,
        total: response.total,
        page: response.page,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((item) => ({ type: 'PatientVerification' as const, id: item.id })),
              { type: 'PatientVerification', id: 'LIST' },
            ]
          : [{ type: 'PatientVerification', id: 'LIST' }],
    }),

    getVerification: build.query<VerificationDetail, string>({
      query: (id) => `/patient-verifications/${id}`,
      transformResponse: (response: { status: string; data: VerificationDetail }) => response.data,
      providesTags: (_result, _error, id) => [{ type: 'PatientVerification', id }],
    }),

    approveVerification: build.mutation<void, string>({
      query: (id) => ({ url: `/patient-verifications/${id}/approve`, method: 'PATCH' }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'PatientVerification', id },
        { type: 'PatientVerification', id: 'LIST' },
        { type: 'Patient', id: 'LIST' },
        'Dashboard',
        'AuditLog',
      ],
    }),

    rejectVerification: build.mutation<void, { id: string; rejectionReason: string }>({
      query: ({ id, rejectionReason }) => ({
        url: `/patient-verifications/${id}/reject`,
        method: 'PATCH',
        body: { rejectionReason },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'PatientVerification', id },
        { type: 'PatientVerification', id: 'LIST' },
        { type: 'Patient', id: 'LIST' },
        'Dashboard',
        'AuditLog',
      ],
    }),
  }),
})

export const {
  useGetPatientsQuery,
  useGetPatientQuery,
  useGetVerificationsQuery,
  useGetVerificationQuery,
  useApproveVerificationMutation,
  useRejectVerificationMutation,
} = patientsApi
