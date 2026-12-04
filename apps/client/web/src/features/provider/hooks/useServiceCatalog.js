'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { providerApi } from '../api/provider-api';
import { providerKeys } from '../api/query-keys';

/** The admin-published services this provider's type may apply for, with the provider's own readiness. */
export function useAvailableServices(filters = {}, enabled = true) {
  return useQuery({
    queryKey: providerKeys.availableServices(filters),
    queryFn: () => providerApi.availableServices(filters),
    enabled,
    staleTime: 60_000,
  });
}

/** One service with its requirements, this provider's document states, blockers and current application. */
export function useAvailableService(catalogId, enabled = true) {
  return useQuery({
    queryKey: providerKeys.availableService(catalogId),
    queryFn: () => providerApi.availableService(catalogId),
    enabled: enabled && Boolean(catalogId),
    staleTime: 60_000,
  });
}

export function useApprovedServices(enabled = true) {
  return useQuery({
    queryKey: providerKeys.approvedServices(),
    queryFn: providerApi.approvedServices,
    enabled,
    staleTime: 60_000,
  });
}

export function useCatalogCategories(enabled = true) {
  return useQuery({
    queryKey: providerKeys.catalogCategories(),
    queryFn: providerApi.catalogCategories,
    enabled,
    staleTime: 60 * 60_000,
  });
}

/** The provider's own service applications, filtered by lifecycle group (open | approved | closed | all). */
export function useMyServiceApplications(status, enabled = true) {
  return useQuery({
    queryKey: providerKeys.serviceApplications(status),
    queryFn: () => providerApi.myServiceApplications(status),
    enabled,
    staleTime: 30_000,
  });
}

export function useServiceApplication(id, enabled = true) {
  return useQuery({
    queryKey: providerKeys.serviceApplication(id),
    queryFn: () => providerApi.serviceApplication(id),
    enabled: enabled && Boolean(id),
    staleTime: 30_000,
  });
}

/** Creating the application. After it succeeds every catalog + application query is refreshed (§8). */
export function useApplyForService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ catalogId, note }) => providerApi.applyForService({ catalogId, note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['provider', 'available-services'] });
      queryClient.invalidateQueries({ queryKey: ['provider', 'service-applications'] });
    },
  });
}

/** Answering an admin information request; the application is refreshed on success. */
export function useRespondServiceInfo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, response }) => providerApi.respondServiceInfo(id, response),
    onSuccess: (application) => {
      if (application?.id) queryClient.setQueryData(providerKeys.serviceApplication(application.id), application);
      queryClient.invalidateQueries({ queryKey: ['provider', 'service-applications'] });
    },
  });
}

export function useUploadServiceDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ catalogId, requirementKey, file, expiresAt, onProgress, signal }) =>
      providerApi.uploadServiceDocument({ catalogId, requirementKey, file, expiresAt }, { onProgress, signal }),
    onSuccess: (service, { catalogId }) => {
      if (service) queryClient.setQueryData(providerKeys.availableService(catalogId), service);
      queryClient.invalidateQueries({ queryKey: ['provider', 'available-services'] });
    },
  });
}

export function useReplaceApplicationDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ applicationId, requirementKey, file, expiresAt, onProgress, signal }) =>
      providerApi.replaceApplicationDocument({ applicationId, requirementKey, file, expiresAt }, { onProgress, signal }),
    onSuccess: (application) => {
      if (application?.id) queryClient.setQueryData(providerKeys.serviceApplication(application.id), application);
      queryClient.invalidateQueries({ queryKey: ['provider', 'service-applications'] });
      queryClient.invalidateQueries({ queryKey: ['provider', 'available-services'] });
    },
  });
}

export function useMyPracticalAssessments(enabled = true) {
  return useQuery({
    queryKey: ['provider', 'practical-assessments'],
    queryFn: providerApi.myPracticalAssessments,
    enabled,
    staleTime: 30_000,
  });
}
