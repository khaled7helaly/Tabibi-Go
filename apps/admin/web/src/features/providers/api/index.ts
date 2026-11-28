/**
 * src/features/providers/api/index.ts
 * ------------------------------------------------------------------
 * Re-export all RTK Query hooks from endpoints.
 */
export {
  useGetProviderApplicationsQuery,
  useGetProviderApplicationQuery,
  useUpdateProviderMutation,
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
} from './endpoints';