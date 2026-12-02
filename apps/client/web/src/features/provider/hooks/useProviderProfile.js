'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { providerApi } from '../api/provider-api';
import { providerKeys } from '../api/query-keys';

/** { email, profile } — or null when the provider hasn't created a profile yet. */
export function useProviderProfile() {
  return useQuery({ queryKey: providerKeys.profile(), queryFn: providerApi.myProfile, staleTime: 60_000 });
}

export function useProfessions() {
  return useQuery({ queryKey: providerKeys.professions(), queryFn: providerApi.professions, staleTime: 60 * 60_000 });
}

function useProfileWrite(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data) => {
      if (data?.profile) queryClient.setQueryData(providerKeys.profile(), (previous) => ({ ...previous, ...data }));
      // Profession changes change the required documents.
      queryClient.invalidateQueries({ queryKey: providerKeys.requirements() });
    },
  });
}

/** Create or complete the profile (POST /profiles/provider upserts). */
export function useSaveProfile() {
  return useProfileWrite(providerApi.saveProfile);
}

/** Partial updates: areas, availability, bio… (PUT /profiles/me). */
export function useUpdateProfile() {
  return useProfileWrite(providerApi.updateProfile);
}

export function useUploadPhoto() {
  return useProfileWrite(({ file, onProgress }) => providerApi.uploadPhoto(file, { onProgress }));
}

/** "متاح" switch: optimistic, rolls back on error. */
export function useAvailabilityToggle() {
  const queryClient = useQueryClient();
  const key = providerKeys.profile();
  return useMutation({
    mutationFn: (isAvailable) => providerApi.setAvailable(isAvailable),
    onMutate: async (isAvailable) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      queryClient.setQueryData(key, (data) => (data?.profile ? { ...data, profile: { ...data.profile, isAvailable } } : data));
      return { previous };
    },
    onError: (_error, _value, context) => queryClient.setQueryData(key, context?.previous),
    onSuccess: (data) => {
      if (data?.profile) queryClient.setQueryData(key, (previous) => ({ ...previous, ...data }));
    },
  });
}
