/**
 * THE ONLY FILE THAT KNOWS THE CLIENT API ROUTES FOR THE PROVIDER AREA.
 * Paths are relative to CLIENT_API_URL (e.g. http://localhost:5000/api). The browser reaches them through
 * the same-origin /api/v1 rewrite, so session cookies travel with every call.
 *
 * Status of each route against the Client API docs:
 *   EXISTS  — documented in BACKEND_DOCUMENTATION.md
 *   VERIFY  — the feature exists (service.routes.js / serviceRequest.routes.js) but the exact path isn't documented
 *   GAP     — missing; see BACKEND_CONTRACT.md for the exact spec
 */
const profileBody = (values) => {
  if (!values?.education) return values;
  return {
    ...values,
    education: values.education.map(({ year, graduationYear, ...rest }) => {
      const grad = graduationYear ?? year;
      return {
        ...rest,
        ...(grad !== undefined && grad !== '' ? { graduationYear: Number(grad) } : {}),
      };
    }),
  };
};

const serviceBody = (values) => ({
  title: values.title,
  description: values.description,
  price: Number(values.price),
  currency: values.currency ?? 'EGP',
  durationMinutes: Number(values.durationMinutes),
  serviceAreas: values.serviceAreas,
  ...(values.categoryId ? { categoryId: values.categoryId } : {}),
  ...(values.publicationStatus ? { publicationStatus: values.publicationStatus } : {}),
});

const createServiceBody = (values) => ({
  title: values.title,
  description: values.description,
  price: Number(values.price),
  currency: values.currency ?? 'EGP',
  durationMinutes: Number(values.durationMinutes),
  serviceAreas: values.serviceAreas,
  ...(values.categoryId ? { categoryId: values.categoryId } : {}),
  publishImmediately: values.publicationStatus !== 'draft',
});

/** Status values the UI tracks for each action on a booking; provider-api routes respond / cancel / status. */
export const REQUEST_ACTIONS = Object.freeze({
  accept: 'accepted',
  decline: 'rejected',
  start: 'in_progress',
  complete: 'completed',
  cancel: 'cancelled',
});

export const PROVIDER_ENDPOINTS = {
  // Profiles — EXISTS
  myProfile: { method: 'GET', path: () => '/profiles/me' },
  professions: { method: 'GET', path: () => '/profiles/professions' },
  saveProfile: { method: 'POST', path: () => '/profiles/provider', body: profileBody },
  updateProfile: { method: 'PUT', path: () => '/profiles/me', body: profileBody },
  // GAP (G2): public photo upload (multipart field "photo"); sets ProviderProfile.photoUrl
  uploadPhoto: { method: 'POST', path: () => '/profiles/me/photo', field: 'photo' },
  // GAP (G3): ProviderProfile.isAvailable (Boolean), accepted by PUT /profiles/me for approved providers only
  setAvailable: { method: 'PUT', path: () => '/profiles/me', body: ({ isAvailable }) => ({ isAvailable }) },

  // Documents — EXISTS
  requirements: { method: 'GET', path: () => '/documents/requirements' },
  uploadDocument: { method: 'POST', path: () => '/documents/upload', field: 'file' },
  deleteDocument: { method: 'DELETE', path: (id) => `/documents/${id}` },
  documentFile: { method: 'GET', path: (id) => `/documents/${id}/download` },

  // Provider application — EXISTS
  applicationStatus: { method: 'GET', path: () => '/provider-applications/status' },
  // Interviews / practical exams scheduled by the Admin (read-only) — GET /api/provider-applications/assessments
  assessments: { method: 'GET', path: () => '/provider-applications/assessments' },
  submitApplication: {
    method: 'POST',
    path: () => '/provider-applications/submit',
    body: ({ licenseNumber, licenseExpiry }) => ({ licenseNumber, licenseExpiry }),
  },

  // Services — aligned with src/routes/service.routes.js & service.service.js
  myServices: { method: 'GET', path: () => '/services/my-services' },
  serviceCategories: { method: 'GET', path: () => '/services/categories' },
  createService: { method: 'POST', path: () => '/services', body: createServiceBody },
  updateService: { method: 'PUT', path: (id) => `/services/${id}`, body: serviceBody },
  setPublication: {
    method: 'PUT',
    path: (id) => `/services/${id}`,
    body: ({ publicationStatus }) => ({ publicationStatus }),
  },

  // Service requests (bookings) — aligned with src/routes/serviceRequest.routes.js
  myRequests: { method: 'GET', path: () => '/service-requests/provider-requests' },
  requestDetails: { method: 'GET', path: (id) => `/service-requests/${id}` },
  respondRequest: {
    method: 'POST',
    path: (id) => `/service-requests/${id}/respond`,
    body: ({ action, reason }) => ({ action, ...(reason ? { reason } : {}) }),
  },
  cancelRequest: {
    method: 'POST',
    path: (id) => `/service-requests/${id}/cancel`,
    body: ({ reason }) => ({ ...(reason ? { reason } : {}) }),
  },
  updateRequestStatus: {
    method: 'PATCH',
    path: (id) => `/service-requests/${id}/status`,
    body: ({ status, reason, notes }) => ({ status, ...(notes || reason ? { notes: notes ?? reason } : {}) }),
  },

  // Public provider profile — mounted at GET /api/providers/:id in src/routes/publicProvider.routes.js
  publicProvider: { method: 'GET', path: (id) => `/providers/${id}` },
  // GAP (G1): ids + names + updatedAt of approved providers, for the sitemap
  publicProviders: { method: 'GET', path: () => '/providers/public' },
};
