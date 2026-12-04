'use client';

import { useQuery } from '@tanstack/react-query';
import { catalogApi } from '../services/catalog-api';

export const catalogKeys = {
  all: ['public-catalog'],
  categories: () => ['public-catalog', 'categories'],
  services: (filters = {}) => ['public-catalog', 'services', filters],
  service: (idOrCode) => ['public-catalog', 'service', idOrCode],
  serviceProviders: (idOrCode, filters = {}) => ['public-catalog', 'service-providers', idOrCode, filters],
  providerSearch: (filters = {}) => ['public-catalog', 'provider-search', filters],
  providerReviews: (id, filters = {}) => ['public-catalog', 'provider-reviews', id, filters],
};

export function usePublicCategories() {
  return useQuery({
    queryKey: catalogKeys.categories(),
    queryFn: () => catalogApi.listCategories(),
    staleTime: 60_000,
  });
}

export function usePublicServices(filters = {}) {
  return useQuery({
    queryKey: catalogKeys.services(filters),
    queryFn: () => catalogApi.listServices(filters),
    staleTime: 30_000,
  });
}

export function usePublicService(idOrCode) {
  return useQuery({
    queryKey: catalogKeys.service(idOrCode),
    queryFn: () => catalogApi.getService(idOrCode),
    enabled: Boolean(idOrCode),
    staleTime: 30_000,
  });
}

export function useServiceApprovedProviders(idOrCode, filters = {}) {
  return useQuery({
    queryKey: catalogKeys.serviceProviders(idOrCode, filters),
    queryFn: () => catalogApi.listServiceProviders(idOrCode, filters),
    enabled: Boolean(idOrCode),
    staleTime: 15_000,
  });
}

/** Search all approved providers across the platform (not restricted to one service). */
export function useProviderSearch(filters = {}) {
  return useQuery({
    queryKey: catalogKeys.providerSearch(filters),
    queryFn: () => catalogApi.searchProviders(filters),
    staleTime: 15_000,
  });
}

/** Paginated public reviews for one provider. */
export function useProviderReviews(providerId, filters = {}) {
  return useQuery({
    queryKey: catalogKeys.providerReviews(providerId, filters),
    queryFn: () => catalogApi.getProviderReviews(providerId, filters),
    enabled: Boolean(providerId),
    staleTime: 60_000,
  });
}
