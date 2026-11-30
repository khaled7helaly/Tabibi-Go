import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  PatientRequestItem,
  Profession,
  ServiceCatalogItem
} from "@/types";
import type {
  AcceptOfferResponseData,
  CreatePatientRequestPayload,
  PatientRequestDetailData
} from "../types";

export const patientRequestsService = {
  listProfessions() {
    return apiRequest<{ professions: Profession[] }>(
      API_ENDPOINTS.profiles.professions
    );
  },

  listCatalogServiceTypes(professionId?: string) {
    return apiRequest<ServiceCatalogItem[]>(API_ENDPOINTS.catalog.serviceTypes, {
      params: { professionId, limit: 100 }
    });
  },

  createRequest(payload: CreatePatientRequestPayload) {
    return apiRequest<PatientRequestItem>(API_ENDPOINTS.patient.requests, {
      method: "POST",
      body: payload
    });
  },

  listRequests(page = 1, limit = 15) {
    return apiRequest<PatientRequestItem[]>(API_ENDPOINTS.patient.requests, {
      params: { page, limit }
    });
  },

  getRequestDetail(requestId: string) {
    return apiRequest<PatientRequestDetailData>(
      API_ENDPOINTS.patient.requestDetail(requestId)
    );
  },

  cancelRequest(requestId: string, reason: string) {
    return apiRequest<PatientRequestItem>(
      API_ENDPOINTS.patient.cancelRequest(requestId),
      {
        method: "PATCH",
        body: { reason }
      }
    );
  },

  acceptOffer(requestId: string, offerId: string) {
    return apiRequest<AcceptOfferResponseData>(
      API_ENDPOINTS.patient.acceptOffer(requestId, offerId),
      { method: "POST" }
    );
  }
};
