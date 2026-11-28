/**
 * src/features/services/servicesApi.ts
 * ------------------------------------------------------------------
 * RTK Query endpoints for the Services area of the Admin API:
 *   /service-catalog   the services providers can ask to offer (owner/super-admin edit)
 *   /service-accesses  the providers' requests and their practical exams
 *   /service-cards     the read-only card monitor (providers edit cards in the Client app)
 *
 * Rules mirrored from services/serviceCatalogService.js, serviceAccessService.js,
 * serviceCardService.js and accessReviewService.js:
 * - catalog writes are owner/super-admin only; a service is deactivated, never deleted,
 * - an open access is requested | in_assessment; approve needs zero blockers (the server
 *   computes them), reject needs a 5-500 character reason, revoke (owner/super-admin)
 *   re-asks the password,
 * - a failed service exam rejects the access in the same transaction,
 * - every mutating call can answer 400 (wrong state, blockers) or 409
 *   CHANGED_MEANWHILE; pages toast the server's own message and refetch.
 * List rows use `id`; the access detail's raw document uses `_id` (raw model doc).
 */

import { baseApi } from '@/store/baseApi'
import type { AssessmentType, Reviewer } from '@/features/providers/providersApi'

// ------------------------------------------------------------------
// Enums (constants/schema.js)
// ------------------------------------------------------------------

export type AccessStatus = 'requested' | 'in_assessment' | 'approved' | 'rejected' | 'revoked'
export type CardStatus = 'draft' | 'published' | 'unpublished'
export type ExamStatus = 'scheduled' | 'completed' | 'cancelled'
export type ExamResult = 'pending' | 'passed' | 'failed'

// ------------------------------------------------------------------
// Service catalog
// ------------------------------------------------------------------

export interface CatalogProfession {
  id: string
  code: string
  nameAr: string
  nameEn: string
}

export interface CatalogItem {
  _id: string
  code: string
  nameAr: string
  nameEn: string
  descriptionAr?: string
  descriptionEn?: string
  professionIds: string[]
  professions: CatalogProfession[]
  isActive: boolean
  requiresPracticalExam: boolean
  practicalChecklist?: string[]
  requirements?: string[]
  durationOptions?: number[]
  priceReference?: { min: number; max: number } | null
  eligibility?: { minRating?: number; maxRating?: number } | null
  createdAt: string
  updatedAt: string
}

/** POST /service-catalog and PATCH /service-catalog/:id (null removes priceReference/eligibility). */
export interface CatalogPayload {
  code?: string
  nameAr?: string
  nameEn?: string
  descriptionAr?: string
  descriptionEn?: string
  professionIds?: string[]
  requiresPracticalExam?: boolean
  practicalChecklist?: string[]
  requirements?: string[]
  durationOptions?: number[]
  priceReference?: { min: number; max: number } | null
  eligibility?: { minRating?: number; maxRating?: number } | null
}

// ------------------------------------------------------------------
// Service access (queue rows use id; the detail's raw access doc uses _id)
// ------------------------------------------------------------------

export interface AccessListItem {
  id: string
  status: AccessStatus
  requestedAt: string
  reviewedAt: string | null
  revokedAt: string | null
  provider: {
    id: string
    fullName: string
    ratingAvg: number | null
    ratingCount: number
    profession: { code: string; nameAr: string } | null
  } | null
  catalog: {
    id: string
    code: string
    nameAr: string
    nameEn: string
    requiresPracticalExam: boolean
  } | null
  latestExam: { id: string; status: ExamStatus; result: ExamResult; scheduledAt: string } | null
}

export interface ServiceExamItem {
  id: string
  examType: AssessmentType
  scheduledAt: string
  meetingUrl: string | null
  location: string | null
  description: string | null
  status: ExamStatus
  result: ExamResult
  notes: string | null // staff only
  checklist: { item: string; passed: boolean | null }[]
  reviewedBy: Reviewer | null
}

export interface AccessDetail {
  access: {
    _id: string
    providerId: string
    catalogId: string
    status: AccessStatus
    requestedAt: string
    reviewedAt?: string
    reviewedBy?: Reviewer | null
    rejectionReason?: string
    revokedAt?: string
    revokedBy?: Reviewer | null
    revocationReason?: string
    createdAt: string
    updatedAt: string
  }
  provider: {
    id: string
    fullName: string
    photoUrl: string | null
    yearsOfExperience: number | null
    ratingAvg: number | null
    ratingCount: number
    isApproved: boolean
    profession: { id: string; code: string; nameAr: string; nameEn: string } | null
    applicationId: string | null
  } | null
  catalog: {
    id: string
    code: string
    nameAr: string
    nameEn: string
    requirements: string[]
    practicalChecklist?: string[]
    requiresPracticalExam: boolean
    durationOptions?: number[]
    priceReference: { min: number; max: number } | null
    eligibility: { minRating?: number; maxRating?: number } | null
    isActive: boolean
  } | null
  exams: ServiceExamItem[]
  card: {
    id: string
    status: CardStatus
    price: number | null
    durationMinutes: number | null
    publishedAt: string | null
  } | null
  blockers: string[]
  readyToApprove: boolean
}

// ------------------------------------------------------------------
// Service cards (read only)
// ------------------------------------------------------------------

export interface ServiceCardItem {
  id: string
  titleAr: string
  titleEn: string
  status: CardStatus
  price: number | null
  durationMinutes: number | null
  publishedAt: string | null
  provider: { id: string; fullName: string } | null
  catalog: { id: string; code: string } | null
}

// ------------------------------------------------------------------
// Payloads
// ------------------------------------------------------------------

export interface ExamSchedulePayload {
  examType: AssessmentType
  scheduledAt: string
  description?: string
  meetingUrl?: string
  location?: string
}

export type ExamUpdatePayload = Partial<ExamSchedulePayload>

export interface ExamCompletePayload {
  checklist: boolean[]
  notes?: string
}

// ------------------------------------------------------------------
// Queries
// ------------------------------------------------------------------

export interface CatalogListQuery {
  professionId?: string
  isActive?: 'true' | 'false' | 'all'
  q?: string
  page?: number
  limit?: number
}

export interface AccessListQuery {
  status?: AccessStatus | 'open' | 'all'
  catalogId?: string
  page?: number
  limit?: number
}

export interface CardsQuery {
  status?: CardStatus | 'all'
  catalogId?: string
  page?: number
  limit?: number
}

interface ListEnvelope<T> {
  status: string
  total: number
  page: number
  data: T
}

// ------------------------------------------------------------------
// Cache tags
// ------------------------------------------------------------------

const CATALOG_TAGS = (_result: unknown, _error: unknown, id: string) => [
  { type: 'ServiceCatalog' as const, id },
  { type: 'ServiceCatalog' as const, id: 'LIST' },
  'Dashboard' as const,
  'AuditLog' as const,
]

const ACCESS_TAGS = (_result: unknown, _error: unknown, id: string) => [
  { type: 'ServiceAccess' as const, id },
  { type: 'ServiceAccess' as const, id: 'LIST' },
  { type: 'ServiceCard' as const, id: 'LIST' },
  'Dashboard' as const,
  'AuditLog' as const,
]

// ------------------------------------------------------------------
// Endpoints
// ------------------------------------------------------------------

export const servicesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // ----- catalog -----
    getCatalogItems: build.query<{ items: CatalogItem[]; total: number; page: number }, CatalogListQuery>({
      query: ({ professionId, isActive = 'all', q, page = 1, limit = 20 }) => ({
        url: '/service-catalog',
        params: {
          isActive,
          page,
          limit,
          ...(professionId && professionId !== 'all' ? { professionId } : {}),
          ...(q && q.trim() ? { q: q.trim() } : {}),
        },
      }),
      transformResponse: (response: ListEnvelope<{ catalogItems: CatalogItem[] }>) => ({
        items: response.data.catalogItems,
        total: response.total,
        page: response.page,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((item) => ({ type: 'ServiceCatalog' as const, id: item._id })),
              { type: 'ServiceCatalog' as const, id: 'LIST' },
            ]
          : [{ type: 'ServiceCatalog' as const, id: 'LIST' }],
    }),

    getCatalogItem: build.query<CatalogItem, string>({
      query: (id) => `/service-catalog/${id}`,
      transformResponse: (response: { status: string; data: { catalogItem: CatalogItem } }) => response.data.catalogItem,
      providesTags: (_result, _error, id) => [{ type: 'ServiceCatalog', id }],
    }),

    createCatalogItem: build.mutation<CatalogItem, CatalogPayload>({
      query: (payload) => ({ url: '/service-catalog', method: 'POST', body: payload }),
      transformResponse: (response: { status: string; data: { catalogItem: CatalogItem } }) => response.data.catalogItem,
      invalidatesTags: (_r, _e) => CATALOG_TAGS(_r, _e, 'LIST'),
    }),

    updateCatalogItem: build.mutation<CatalogItem, { id: string; payload: CatalogPayload }>({
      query: ({ id, payload }) => ({ url: `/service-catalog/${id}`, method: 'PATCH', body: payload }),
      transformResponse: (response: { status: string; data: { catalogItem: CatalogItem } }) => response.data.catalogItem,
      invalidatesTags: (_r, _e, { id }) => CATALOG_TAGS(_r, _e, id),
    }),

    activateCatalogItem: build.mutation<unknown, string>({
      query: (id) => ({ url: `/service-catalog/${id}/activate`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => CATALOG_TAGS(_r, _e, id),
    }),

    deactivateCatalogItem: build.mutation<unknown, string>({
      query: (id) => ({ url: `/service-catalog/${id}/deactivate`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => CATALOG_TAGS(_r, _e, id),
    }),

    // ----- service access -----
    getServiceAccesses: build.query<{ items: AccessListItem[]; total: number; page: number }, AccessListQuery>({
      query: ({ status = 'open', catalogId, page = 1, limit = 20 }) => ({
        url: '/service-accesses',
        params: {
          status,
          page,
          limit,
          ...(catalogId && catalogId !== 'all' ? { catalogId } : {}),
        },
      }),
      transformResponse: (response: ListEnvelope<{ accesses: AccessListItem[] }>) => ({
        items: response.data.accesses,
        total: response.total,
        page: response.page,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((item) => ({ type: 'ServiceAccess' as const, id: item.id })),
              { type: 'ServiceAccess' as const, id: 'LIST' },
            ]
          : [{ type: 'ServiceAccess' as const, id: 'LIST' }],
    }),

    getServiceAccess: build.query<AccessDetail, string>({
      query: (id) => `/service-accesses/${id}`,
      transformResponse: (response: { status: string; data: AccessDetail }) => response.data,
      providesTags: (_result, _error, id) => [{ type: 'ServiceAccess', id }],
    }),

    scheduleServiceExam: build.mutation<unknown, { id: string; payload: ExamSchedulePayload }>({
      query: ({ id, payload }) => ({ url: `/service-accesses/${id}/exams`, method: 'POST', body: payload }),
      invalidatesTags: (_r, _e, { id }) => ACCESS_TAGS(_r, _e, id),
    }),

    updateServiceExam: build.mutation<unknown, { id: string; examId: string; payload: ExamUpdatePayload }>({
      query: ({ id, examId, payload }) => ({
        url: `/service-accesses/${id}/exams/${examId}`,
        method: 'PATCH',
        body: payload,
      }),
      invalidatesTags: (_r, _e, { id }) => ACCESS_TAGS(_r, _e, id),
    }),

    completeServiceExam: build.mutation<unknown, { id: string; examId: string; payload: ExamCompletePayload }>({
      query: ({ id, examId, payload }) => ({
        url: `/service-accesses/${id}/exams/${examId}/complete`,
        method: 'PATCH',
        body: payload,
      }),
      invalidatesTags: (_r, _e, { id }) => ACCESS_TAGS(_r, _e, id),
    }),

    cancelServiceExam: build.mutation<unknown, { id: string; examId: string }>({
      query: ({ id, examId }) => ({ url: `/service-accesses/${id}/exams/${examId}/cancel`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, { id }) => ACCESS_TAGS(_r, _e, id),
    }),

    approveServiceAccess: build.mutation<unknown, string>({
      query: (id) => ({ url: `/service-accesses/${id}/approve`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => ACCESS_TAGS(_r, _e, id),
    }),

    rejectServiceAccess: build.mutation<unknown, { id: string; rejectionReason: string }>({
      query: ({ id, rejectionReason }) => ({
        url: `/service-accesses/${id}/reject`,
        method: 'PATCH',
        body: { rejectionReason },
      }),
      invalidatesTags: (_r, _e, { id }) => ACCESS_TAGS(_r, _e, id),
    }),

    revokeServiceAccess: build.mutation<unknown, { id: string; revocationReason: string; currentPassword: string }>({
      query: ({ id, revocationReason, currentPassword }) => ({
        url: `/service-accesses/${id}/revoke`,
        method: 'PATCH',
        body: { revocationReason, currentPassword },
      }),
      invalidatesTags: (_r, _e, { id }) => ACCESS_TAGS(_r, _e, id),
    }),

    // ----- service cards (read only) -----
    getServiceCards: build.query<{ items: ServiceCardItem[]; total: number; page: number }, CardsQuery>({
      query: ({ status = 'all', catalogId, page = 1, limit = 20 }) => ({
        url: '/service-cards',
        params: {
          status,
          page,
          limit,
          ...(catalogId && catalogId !== 'all' ? { catalogId } : {}),
        },
      }),
      transformResponse: (response: ListEnvelope<{ cards: ServiceCardItem[] }>) => ({
        items: response.data.cards,
        total: response.total,
        page: response.page,
      }),
      providesTags: [{ type: 'ServiceCard', id: 'LIST' }],
    }),
  }),
})

export const {
  useGetCatalogItemsQuery,
  useGetCatalogItemQuery,
  useCreateCatalogItemMutation,
  useUpdateCatalogItemMutation,
  useActivateCatalogItemMutation,
  useDeactivateCatalogItemMutation,
  useGetServiceAccessesQuery,
  useGetServiceAccessQuery,
  useScheduleServiceExamMutation,
  useUpdateServiceExamMutation,
  useCompleteServiceExamMutation,
  useCancelServiceExamMutation,
  useApproveServiceAccessMutation,
  useRejectServiceAccessMutation,
  useRevokeServiceAccessMutation,
  useGetServiceCardsQuery,
} = servicesApi
