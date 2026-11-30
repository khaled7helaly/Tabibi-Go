import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { ServiceItem } from "@/types";

export interface CatalogAccessOption {
  catalogId: string;
  name: string;
  description?: string;
  durationOptions?: number[];
  priceReference?: { min?: number; max?: number; currency?: string };
  accessStatus:
    | "not_requested"
    | "requested"
    | "in_assessment"
    | "approved"
    | "rejected"
    | "revoked";
  serviceAccessId?: string | null;
  decisionReason?: string | null;
  revokeReason?: string | null;
}

export interface ProviderAssessmentItem {
  serviceAccessId: string;
  catalogItem: { _id: string; name: string };
  status: string;
  decisionReason?: string | null;
  decidedAt?: string | null;
}

export const providerServicesService = {
  listMyServices() {
    return apiRequest<ServiceItem[]>(API_ENDPOINTS.provider.services);
  },

  listAvailableCatalog() {
    return apiRequest<CatalogAccessOption[]>(
      API_ENDPOINTS.provider.availableServices
    );
  },

  requestAccess(catalogIds: string[]) {
    return apiRequest<unknown[]>(API_ENDPOINTS.provider.requestServiceAccess, {
      method: "POST",
      body: { catalogIds }
    });
  },

  listAssessments() {
    return apiRequest<ProviderAssessmentItem[]>(
      API_ENDPOINTS.provider.assessments
    );
  },

  editService(
    serviceId: string,
    payload: { description?: string; price?: number; durationMinutes?: number }
  ) {
    return apiRequest<ServiceItem>(
      API_ENDPOINTS.provider.serviceDetail(serviceId),
      {
        method: "PATCH",
        body: payload
      }
    );
  },

  publishService(serviceId: string) {
    return apiRequest<ServiceItem>(
      API_ENDPOINTS.provider.publishService(serviceId),
      { method: "POST" }
    );
  },

  unpublishService(serviceId: string) {
    return apiRequest<ServiceItem>(
      API_ENDPOINTS.provider.unpublishService(serviceId),
      { method: "POST" }
    );
  }
};
