'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { providerApi } from '../api/provider-api';
import { providerKeys } from '../api/query-keys';
import { PUBLICATION } from '../constants/statuses';

export function useMyServices(enabled = true) {
  return useQuery({ queryKey: providerKeys.services(), queryFn: providerApi.myServices, enabled, staleTime: 30_000 });
}

export function useServiceCategories(enabled = true) {
  return useQuery({ queryKey: providerKeys.categories(), queryFn: providerApi.categories, enabled, staleTime: 60 * 60_000 });
}

export function publishedCount(services = []) {
  return services.filter((item) => item.publicationStatus === PUBLICATION.PUBLISHED).length;
}

function useServiceWrite(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (service) => {
      queryClient.setQueryData(providerKeys.services(), (list = []) => {
        if (!service?.id) return list;
        const exists = list.some((item) => item.id === service.id);
        return exists ? list.map((item) => (item.id === service.id ? service : item)) : [service, ...list];
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: providerKeys.services() }),
  });
}

export function useCreateService() {
  return useServiceWrite(providerApi.createService);
}

export function useUpdateService() {
  return useServiceWrite(({ id, values }) => providerApi.updateService(id, values));
}

export function useSetPublication() {
  return useServiceWrite(({ id, publicationStatus }) => providerApi.setPublication(id, publicationStatus));
}
