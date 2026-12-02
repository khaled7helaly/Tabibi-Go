'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { providerApi } from '../api/provider-api';
import { providerKeys } from '../api/query-keys';

/** { providerApproved, application } — polled slowly while the application waits for the admin. */
export function useApplicationStatus(enabled = true) {
  return useQuery({
    queryKey: providerKeys.application(),
    queryFn: providerApi.applicationStatus,
    enabled,
    staleTime: 30_000,
    refetchInterval: (query) => {
      const status = query.state.data?.application?.status;
      return status === 'submitted' || status === 'under_review' || status === 'interview_required' ? 120_000 : false;
    },
  });
}

export function useSubmitApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: providerApi.submitApplication,
    onSuccess: (data) => {
      queryClient.setQueryData(providerKeys.application(), data);
      queryClient.invalidateQueries({ queryKey: providerKeys.profile() });
    },
  });
}
