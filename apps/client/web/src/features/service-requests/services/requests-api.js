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

export const requestsApi = {
  async listMyRequests(filters = {}) {
    const res = await apiRequest(`/requests${buildQuery(filters)}`);
    return {
      requests: res?.data?.requests ?? [],
      total: res?.total ?? 0,
      page: res?.page ?? 1,
      limit: res?.limit ?? 20,
    };
  },

  async createPublicRequest(payload) {
    const res = await apiRequest('/requests', { method: 'POST', body: payload });
    return res?.data?.request ?? null;
  },

  async createDirectRequest(payload) {
    const res = await apiRequest('/requests/direct', { method: 'POST', body: payload });
    return res?.data?.request ?? null;
  },

  async cancelRequest(id, reason) {
    const res = await apiRequest(`/requests/${encodeURIComponent(id)}/cancel`, {
      method: 'PATCH',
      body: reason ? { reason } : {},
    });
    return res?.data?.request ?? null;
  },
};
