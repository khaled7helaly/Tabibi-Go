/**
 * src/features/services/api/index.ts
 * ------------------------------------------------------------------
 * Re-export all RTK Query hooks from endpoints.
 */
export {
  useGetCatalogItemsQuery,
  useGetCatalogItemQuery,
  useCreateCatalogItemMutation,
  useUpdateCatalogItemMutation,
  useActivateCatalogItemMutation,
  useDeactivateCatalogItemMutation,
  useGetServiceCardsQuery,
  useGetServiceAccessesQuery,
  useGetServiceAccessQuery,
  useScheduleExamMutation,
  useUpdateExamMutation,
  useCompleteExamMutation,
  useCancelExamMutation,
  useApproveAccessMutation,
  useRejectAccessMutation,
  useRevokeAccessMutation,
} from './endpoints';