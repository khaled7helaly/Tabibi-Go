'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { providerApi } from '../api/provider-api';
import { providerKeys } from '../api/query-keys';

/** Required documents for the provider's profession, each with its status. Needs a profile first. */
export function useRequirements(enabled = true) {
  return useQuery({
    queryKey: providerKeys.requirements(),
    queryFn: providerApi.requirements,
    enabled,
    staleTime: 30_000,
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ type, file, onProgress, signal }) => providerApi.uploadDocument({ type, file }, { onProgress, signal }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: providerKeys.requirements() }),
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => providerApi.deleteDocument(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: providerKeys.requirements() }),
  });
}
