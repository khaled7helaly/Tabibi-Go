'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { providerApi } from '../api/provider-api';
import { providerKeys } from '../api/query-keys';

/** In-app notifications for now: refresh every 20s while the tab is visible. */
const POLL_MS = 20_000;

export function useMyRequests(enabled = true) {
  return useQuery({
    queryKey: providerKeys.requests(),
    queryFn: providerApi.myRequests,
    enabled,
    staleTime: 10_000,
    refetchInterval: enabled ? POLL_MS : false,
  });
}

export function useRequestDetails(id) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: providerKeys.request(id),
    queryFn: () => providerApi.requestDetails(id),
    enabled: Boolean(id),
    initialData: () => queryClient.getQueryData(providerKeys.requests())?.find((item) => item.id === id),
    initialDataUpdatedAt: () => queryClient.getQueryState(providerKeys.requests())?.dataUpdatedAt,
  });
}

/**
 * accept / reject / in_progress / completed — optimistic on the list, then synced with the server.
 * Pass feedback callbacks here (not to mutate): an accepted request leaves the inbox at once, and
 * TanStack Query skips mutate() callbacks of unmounted components.
 */
export function useRequestAction({ onSuccess: notifySuccess, onError: notifyError } = {}) {
  const queryClient = useQueryClient();
  const listKey = providerKeys.requests();

  return useMutation({
    mutationFn: ({ id, status, reason }) => providerApi.updateRequestStatus(id, status, reason),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData(listKey);
      queryClient.setQueryData(listKey, (list = []) => list.map((item) => (item.id === id ? { ...item, status } : item)));
      queryClient.setQueryData(providerKeys.request(id), (item) => (item ? { ...item, status } : item));
      return { previous };
    },
    onError: (error, variables, context) => {
      queryClient.setQueryData(listKey, context?.previous);
      queryClient.invalidateQueries({ queryKey: providerKeys.request(variables.id) });
      notifyError?.(error, variables);
    },
    onSuccess: (updated, variables) => {
      if (updated?.id) queryClient.setQueryData(providerKeys.request(variables.id), updated);
      notifySuccess?.(updated, variables);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: listKey });
      // Completed visits change the balance and the rating.
      queryClient.invalidateQueries({ queryKey: providerKeys.profile() });
    },
  });
}
