import { apiRequest } from '@/lib/api/client';

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const text = qs.toString();
  return text ? `?${text}` : '';
}

export const catalogApi = {
  async listCategories() {
    const res = await apiRequest('/catalog/categories');
    return res?.data?.categories ?? [];
  },

  async listServices(filters = {}) {
    const res = await apiRequest(`/catalog/services${buildQuery(filters)}`);
    return {
      services: res?.data?.services ?? [],
      total: res?.total ?? 0,
      page: res?.page ?? 1,
      limit: res?.limit ?? 20,
    };
  },

  async getService(idOrCode) {
    const res = await apiRequest(`/catalog/services/${encodeURIComponent(idOrCode)}`);
    return res?.data?.service ?? null;
  },

  async listServiceProviders(idOrCode, filters = {}) {
    const res = await apiRequest(`/catalog/services/${encodeURIComponent(idOrCode)}/providers${buildQuery(filters)}`);
    return {
      providers: res?.data?.providers ?? [],
      total: res?.total ?? 0,
      page: res?.page ?? 1,
      limit: res?.limit ?? 20,
    };
  },

  /** GET /api/providers — search all approved providers across the platform */
  async searchProviders(filters = {}) {
    const res = await apiRequest(`/providers${buildQuery(filters)}`);
    return {
      providers: res?.data?.providers ?? [],
      total: res?.total ?? 0,
      page: res?.page ?? 1,
      limit: res?.limit ?? 20,
    };
  },

  /** GET /api/providers/:id/reviews — paginated public reviews for a provider */
  async getProviderReviews(providerId, filters = {}) {
    const res = await apiRequest(`/providers/${encodeURIComponent(providerId)}/reviews${buildQuery(filters)}`);
    return {
      reviews: res?.data?.reviews ?? [],
      ratingAvg: res?.data?.ratingAvg ?? null,
      ratingCount: res?.data?.ratingCount ?? 0,
      total: res?.total ?? 0,
      page: res?.page ?? 1,
      limit: res?.limit ?? 10,
    };
  },
};
