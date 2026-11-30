/**
 * src/features/services/api/endpoints.ts
 * ------------------------------------------------------------------
 * RTK Query endpoints for services (catalog, cards, accesses).
 */

import { baseApi } from '@/store/baseApi';
import { unwrapList, unwrapSingle, type ListEnvelope, type SingleEnvelope } from '@/lib/response';
import type {
  ServiceCatalogListParams,
  ServiceCatalogListResponse,
  ServiceCatalogItem,
  ServiceCatalogCreateRequest,
  ServiceCatalogUpdateRequest,
  ServiceCardListParams,
  ServiceCardListResponse,
  ServiceCard,
  ServiceAccessListParams,
  ServiceAccessListResponse,
  ServiceAccessListItem,
  ServiceAccessDetailResponse,
  ScheduleExamRequest,
  ScheduleExamResponse,
  UpdateExamRequest,
  UpdateExamResponse,
  CompleteExamRequest,
  CompleteExamResponse,
  ApproveAccessResponse,
  RejectAccessResponse,
  RevokeAccessRequest,
  RevokeAccessResponse,
} from '../types';

export const servicesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ============= Service Catalog =============
    getCatalogItems: builder.query<ServiceCatalogListResponse, ServiceCatalogListParams>({
      query: (params) => ({
        url: '/service-catalog',
        params: {
          page: params.page || 1,
          limit: params.limit || 20,
          professionId: params.professionId,
          isActive: params.isActive,
          q: params.q,
        },
      }),
      transformResponse: (response: unknown) =>
        unwrapList(response as ListEnvelope<{ catalogItems: ServiceCatalogItem[] }>),
      providesTags: (result) =>
        result
          ? [
              ...result.catalogItems.map(({ id }) => ({ type: 'ServiceCatalog' as const, id })),
              { type: 'ServiceCatalog', id: 'LIST' },
            ]
          : [{ type: 'ServiceCatalog', id: 'LIST' }],
    }),

    getCatalogItem: builder.query<{ catalogItem: ServiceCatalogItem }, string>({
      query: (id) => `/service-catalog/${id}`,
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<{ catalogItem: ServiceCatalogItem }>),
      providesTags: (_result, _error, id) => [{ type: 'ServiceCatalog', id }],
    }),

    createCatalogItem: builder.mutation<{ catalogItem: ServiceCatalogItem }, ServiceCatalogCreateRequest>({
      query: (data) => ({
        url: '/service-catalog',
        method: 'POST',
        body: data,
      }),
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<{ catalogItem: ServiceCatalogItem }>),
      invalidatesTags: [{ type: 'ServiceCatalog', id: 'LIST' }],
    }),

    updateCatalogItem: builder.mutation<{ catalogItem: ServiceCatalogItem }, { id: string; data: ServiceCatalogUpdateRequest }>({
      query: ({ id, data }) => ({
        url: `/service-catalog/${id}`,
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<{ catalogItem: ServiceCatalogItem }>),
      invalidatesTags: (__result, __error, { id }) => [
        { type: 'ServiceCatalog', id },
        { type: 'ServiceCatalog', id: 'LIST' },
      ],
    }),

    activateCatalogItem: builder.mutation<{ catalogItem: ServiceCatalogItem }, string>({
      query: (id) => ({
        url: `/service-catalog/${id}/activate`,
        method: 'PATCH',
      }),
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<{ catalogItem: ServiceCatalogItem }>),
      invalidatesTags: (_result, _error, id) => [
        { type: 'ServiceCatalog', id },
        { type: 'ServiceCatalog', id: 'LIST' },
      ],
    }),

    deactivateCatalogItem: builder.mutation<{ catalogItem: ServiceCatalogItem }, string>({
      query: (id) => ({
        url: `/service-catalog/${id}/deactivate`,
        method: 'PATCH',
      }),
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<{ catalogItem: ServiceCatalogItem }>),
      invalidatesTags: (_result, _error, id) => [
        { type: 'ServiceCatalog', id },
        { type: 'ServiceCatalog', id: 'LIST' },
      ],
    }),

    // ============= Service Cards (Read-only) =============
    getServiceCards: builder.query<ServiceCardListResponse, ServiceCardListParams>({
      query: (params) => ({
        url: '/service-cards',
        params: {
          page: params.page || 1,
          limit: params.limit || 20,
          status: params.status,
          catalogId: params.catalogId,
          providerId: params.providerId,
        },
      }),
      transformResponse: (response: unknown) =>
        unwrapList(response as ListEnvelope<{ cards: ServiceCard[] }>),
      providesTags: (result) =>
        result
          ? [
              ...result.cards.map(({ id }) => ({ type: 'ServiceCards' as const, id })),
              { type: 'ServiceCards', id: 'LIST' },
            ]
          : [{ type: 'ServiceCards', id: 'LIST' }],
    }),

    // ============= Service Accesses =============
    getServiceAccesses: builder.query<ServiceAccessListResponse, ServiceAccessListParams>({
      query: (params) => ({
        url: '/service-accesses',
        params: {
          page: params.page || 1,
          limit: params.limit || 20,
          status: params.status,
          catalogId: params.catalogId,
          providerId: params.providerId,
        },
      }),
      transformResponse: (response: unknown) =>
        unwrapList(response as ListEnvelope<{ accesses: ServiceAccessListItem[] }>),
      providesTags: (result) =>
        result
          ? [
              ...result.accesses.map(({ id }) => ({ type: 'ServiceAccesses' as const, id })),
              { type: 'ServiceAccesses', id: 'LIST' },
            ]
          : [{ type: 'ServiceAccesses', id: 'LIST' }],
    }),

    getServiceAccess: builder.query<ServiceAccessDetailResponse, string>({
      query: (id) => `/service-accesses/${id}`,
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<ServiceAccessDetailResponse>),
      providesTags: (_result, _error, id) => [{ type: 'ServiceAccesses', id }],
    }),

    // Practical Exam endpoints
    scheduleExam: builder.mutation<ScheduleExamResponse, { id: string; data: ScheduleExamRequest }>({
      query: ({ id, data }) => ({
        url: `/service-accesses/${id}/exams`,
        method: 'POST',
        body: data,
      }),
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<ScheduleExamResponse>),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'ServiceAccesses', id },
        { type: 'ServiceAccesses', id: 'LIST' },
      ],
    }),

    updateExam: builder.mutation<UpdateExamResponse, { id: string; examId: string; data: UpdateExamRequest }>({
      query: ({ id, examId, data }) => ({
        url: `/service-accesses/${id}/exams/${examId}`,
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<UpdateExamResponse>),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'ServiceAccesses', id },
        { type: 'ServiceAccesses', id: 'LIST' },
      ],
    }),

    completeExam: builder.mutation<CompleteExamResponse, { id: string; examId: string; data: CompleteExamRequest }>({
      query: ({ id, examId, data }) => ({
        url: `/service-accesses/${id}/exams/${examId}/complete`,
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<CompleteExamResponse>),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'ServiceAccesses', id },
        { type: 'ServiceAccesses', id: 'LIST' },
      ],
    }),

    cancelExam: builder.mutation<{ practicalExam: UpdateExamResponse['practicalExam'] }, { id: string; examId: string }>({
      query: ({ id, examId }) => ({
        url: `/service-accesses/${id}/exams/${examId}/cancel`,
        method: 'PATCH',
      }),
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<{ practicalExam: UpdateExamResponse['practicalExam'] }>),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'ServiceAccesses', id },
        { type: 'ServiceAccesses', id: 'LIST' },
      ],
    }),

    // Decisions
    approveAccess: builder.mutation<ApproveAccessResponse, string>({
      query: (id) => ({
        url: `/service-accesses/${id}/approve`,
        method: 'PATCH',
      }),
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<ApproveAccessResponse>),
      invalidatesTags: (__result, __error, id) => [
        { type: 'ServiceAccesses', id },
        { type: 'ServiceAccesses', id: 'LIST' },
        { type: 'ServiceCards', id: 'LIST' },
      ],
    }),

    rejectAccess: builder.mutation<RejectAccessResponse, { id: string; rejectionReason: string }>({
      query: ({ id, rejectionReason }) => ({
        url: `/service-accesses/${id}/reject`,
        method: 'PATCH',
        body: { rejectionReason },
      }),
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<RejectAccessResponse>),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'ServiceAccesses', id },
        { type: 'ServiceAccesses', id: 'LIST' },
      ],
    }),

    revokeAccess: builder.mutation<RevokeAccessResponse, { id: string; data: RevokeAccessRequest }>({
      query: ({ id, data }) => ({
        url: `/service-accesses/${id}/revoke`,
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (response: unknown) =>
        unwrapSingle(response as SingleEnvelope<RevokeAccessResponse>),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'ServiceAccesses', id },
        { type: 'ServiceAccesses', id: 'LIST' },
        { type: 'ServiceCards', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  // Catalog
  useGetCatalogItemsQuery,
  useGetCatalogItemQuery,
  useCreateCatalogItemMutation,
  useUpdateCatalogItemMutation,
  useActivateCatalogItemMutation,
  useDeactivateCatalogItemMutation,
  // Cards
  useGetServiceCardsQuery,
  // Accesses
  useGetServiceAccessesQuery,
  useGetServiceAccessQuery,
  useScheduleExamMutation,
  useUpdateExamMutation,
  useCompleteExamMutation,
  useCancelExamMutation,
  useApproveAccessMutation,
  useRejectAccessMutation,
  useRevokeAccessMutation,
} = servicesApi;
