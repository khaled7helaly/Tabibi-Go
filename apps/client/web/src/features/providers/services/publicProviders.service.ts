import { apiRequest, serverFetch } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { PublicProviderSummary, ServiceItem } from "@/types";

export interface PublicProviderResponse {
  provider: PublicProviderSummary;
  services: ServiceItem[];
}

export const publicProvidersService = {
  getPublicProfile(providerId: string) {
    return apiRequest<PublicProviderResponse>(
      API_ENDPOINTS.providers.publicDetail(providerId),
      { skipAuth: true }
    );
  },

  serverGetPublicProfile(providerId: string) {
    return serverFetch<PublicProviderResponse>(
      API_ENDPOINTS.providers.publicDetail(providerId),
      undefined,
      300
    );
  }
};
