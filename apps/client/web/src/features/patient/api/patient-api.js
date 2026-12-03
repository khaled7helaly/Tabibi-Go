import { ApiError, apiRequest } from '@/lib/api/client';
import * as adapt from './adapters';
import { PATIENT_ENDPOINTS as E } from './patient-endpoints';

/** "?a=1&b=2" from an object; empty values are left out. */
function toQuery(query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

const call = (endpoint, { query, signal } = {}) =>
  apiRequest(`${endpoint.path}${toQuery(query)}`, { method: endpoint.method, signal });

/** Browser-side calls for the patient area (the TanStack Query hooks use these). */
export const patientApi = {
  async requests({ signal } = {}) {
    return adapt.adaptRequests(await call(E.myRequests, { query: { page: 1, limit: 50 }, signal }));
  },
  async bookings({ signal } = {}) {
    return adapt.adaptBookings(await call(E.myBookings, { query: { page: 1, limit: 50 }, signal }));
  },
  async notifications({ signal } = {}) {
    return adapt.adaptNotifications(await call(E.notifications, { query: { page: 1, limit: 20 }, signal }));
  },
  async featuredServices({ signal } = {}) {
    return adapt.adaptServices(await call(E.services, { query: { page: 1, limit: 2 }, signal }));
  },
  /**
   * 0 while the backend has no chat yet (the API answers 404). Any other error is a real problem,
   * so it is thrown and the card shows "unavailable" instead of a wrong number.
   */
  async unreadMessages({ signal } = {}) {
    try {
      return adapt.adaptUnreadMessages(await call(E.unreadMessages, { signal }));
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return 0;
      throw error;
    }
  },
};
