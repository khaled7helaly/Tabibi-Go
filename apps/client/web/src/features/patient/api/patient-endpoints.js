/**
 * THE ONLY FILE THAT KNOWS THE CLIENT API ROUTES FOR THE PATIENT AREA.
 * Paths are relative to CLIENT_API_URL (the browser calls them through the same-origin /api/v1 rewrite).
 *
 *   EXISTS - documented in docs/06-client-api.md and found in the backend routes
 *   GAP    - the backend does not have it yet
 */
export const PATIENT_ENDPOINTS = {
  // EXISTS: GET /requests -> { data: [request with offersCount], pagination }
  myRequests: { method: 'GET', path: '/requests' },
  // EXISTS: GET /bookings?status=&page=&limit= -> { data: [booking], pagination }
  myBookings: { method: 'GET', path: '/bookings' },
  // EXISTS: GET /notifications -> { data: [notification], unreadCount, pagination }
  notifications: { method: 'GET', path: '/notifications' },
  // EXISTS (public): GET /services -> published services
  services: { method: 'GET', path: '/services' },
  // GAP: chat between patient and provider is out of scope in the MVP (docs/09-roadmap.md) and the
  // leader said he will build it. This path is a PLACEHOLDER: when his endpoint exists, change it here only.
  unreadMessages: { method: 'GET', path: '/messages/unread-count' },
};
