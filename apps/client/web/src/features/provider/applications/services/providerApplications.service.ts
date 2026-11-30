import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { OfferItem, PatientRequestItem } from "@/types";

export interface ProviderRequestDetailData {
  request: PatientRequestItem;
  myOffer: OfferItem | null;
}

export interface SendOfferPayload {
  price: number;
  availableAt: string;
  durationMinutes: number;
  message?: string;
}

export const providerApplicationsService = {
  listOpenRequests(page = 1, limit = 15) {
    return apiRequest<PatientRequestItem[]>(API_ENDPOINTS.provider.openRequests, {
      params: { page, limit }
    });
  },

  getRequestDetail(requestId: string) {
    return apiRequest<ProviderRequestDetailData>(
      API_ENDPOINTS.provider.requestDetail(requestId)
    );
  },

  sendOffer(requestId: string, payload: SendOfferPayload) {
    return apiRequest<OfferItem>(API_ENDPOINTS.provider.sendOffer(requestId), {
      method: "POST",
      body: payload
    });
  },

  listOwnOffers(page = 1, limit = 15) {
    return apiRequest<OfferItem[]>(API_ENDPOINTS.provider.offers, {
      params: { page, limit }
    });
  },

  withdrawOffer(offerId: string) {
    return apiRequest<OfferItem>(API_ENDPOINTS.provider.withdrawOffer(offerId), {
      method: "PATCH"
    });
  }
};
