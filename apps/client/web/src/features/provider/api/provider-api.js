import { ApiError, apiRequest } from '@/lib/api/client';
import * as adapt from './adapters';
import { PROVIDER_ENDPOINTS as E, REQUEST_ACTIONS } from './provider-endpoints';
import { uploadMultipart } from './upload';

function call(endpoint, { params = [], input } = {}) {
  return apiRequest(endpoint.path(...params), {
    method: endpoint.method,
    body: endpoint.body ? endpoint.body(input ?? {}) : undefined,
  });
}

const notFoundToNull = (error) => {
  if (error instanceof ApiError && error.status === 404) return null;
  throw error;
};

/** Browser-side calls for the provider area (TanStack Query hooks use these). */
export const providerApi = {
  /** null when the provider hasn't created a profile yet (the API answers 404). */
  async myProfile() {
    try {
      return adapt.adaptMyProfile(await call(E.myProfile));
    } catch (error) {
      return notFoundToNull(error);
    }
  },
  async professions() {
    return adapt.adaptProfessions(await call(E.professions));
  },
  async saveProfile(values) {
    return adapt.adaptMyProfile(await call(E.saveProfile, { input: values }));
  },
  async updateProfile(values) {
    return adapt.adaptMyProfile(await call(E.updateProfile, { input: values }));
  },
  async setAvailable(isAvailable) {
    return adapt.adaptMyProfile(await call(E.setAvailable, { input: { isAvailable } }));
  },
  async uploadPhoto(file, options) {
    return adapt.adaptMyProfile(await uploadMultipart(E.uploadPhoto.path(), { [E.uploadPhoto.field]: file }, options));
  },

  async requirements() {
    return adapt.adaptRequirements(await call(E.requirements));
  },
  uploadDocument({ type, file }, options) {
    return uploadMultipart(E.uploadDocument.path(), { documentType: type, [E.uploadDocument.field]: file }, options);
  },
  deleteDocument(id) {
    return call(E.deleteDocument, { params: [id] });
  },
  /** Opens through the same-origin rewrite, so the session cookie authorizes the stream. */
  documentUrl(id) {
    return `/api/v1${E.documentFile.path(id)}`;
  },

  /** { providerApproved, application } — application is null before the first submission. */
  async applicationStatus() {
    try {
      return adapt.adaptApplicationStatus(await call(E.applicationStatus));
    } catch (error) {
      return notFoundToNull(error) ?? { providerApproved: false, application: null };
    }
  },
  /** Interviews and practical exams; an empty list when none is scheduled (or the route isn't there yet). */
  async assessments() {
    try {
      return adapt.adaptAssessments(await call(E.assessments));
    } catch (error) {
      return notFoundToNull(error) ?? { applicationStatus: null, items: [] };
    }
  },
  async submitApplication(values) {
    return adapt.adaptApplicationStatus(await call(E.submitApplication, { input: values }));
  },

  async myServices() {
    return adapt.adaptServices(await call(E.myServices));
  },
  /** Optional on the backend: no categories → the form hides the field. */
  async categories() {
    try {
      return adapt.adaptCategories(await call(E.serviceCategories));
    } catch {
      return [];
    }
  },
  async createService(values) {
    return adapt.adaptServiceResult(await call(E.createService, { input: values }));
  },
  async updateService(id, values) {
    return adapt.adaptServiceResult(await call(E.updateService, { params: [id], input: values }));
  },
  async setPublication(id, publicationStatus) {
    return adapt.adaptServiceResult(await call(E.setPublication, { params: [id], input: { publicationStatus } }));
  },

  async myRequests() {
    return adapt.adaptRequests(await call(E.myRequests));
  },
  async requestDetails(id) {
    try {
      return adapt.adaptRequestResult(await call(E.requestDetails, { params: [id] }));
    } catch (error) {
      return notFoundToNull(error);
    }
  },
  async updateRequestStatus(id, status, reason) {
    if (status === REQUEST_ACTIONS.accept || status === REQUEST_ACTIONS.decline) {
      const action = status === REQUEST_ACTIONS.accept ? 'accept' : 'reject';
      return adapt.adaptRequestResult(await call(E.respondRequest, { params: [id], input: { action, reason } }));
    }
    if (status === REQUEST_ACTIONS.cancel) {
      return adapt.adaptRequestResult(await call(E.cancelRequest, { params: [id], input: { reason } }));
    }
    return adapt.adaptRequestResult(await call(E.updateRequestStatus, { params: [id], input: { status, notes: reason } }));
  },
};
