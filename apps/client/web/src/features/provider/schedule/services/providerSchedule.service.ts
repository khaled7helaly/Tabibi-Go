import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { ApiClientError } from "@/lib/utils/errors";
import type {
  BookingItem,
  ProviderAvailabilitySlot,
  ProviderProfile
} from "@/types";

export const providerScheduleService = {
  async getProfileSafe(): Promise<ProviderProfile | null> {
    try {
      const res = await apiRequest<{ profile: ProviderProfile | null }>(
        API_ENDPOINTS.profiles.me
      );
      return res.data.profile;
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 404) {
        return null;
      }
      throw error;
    }
  },

  updateAvailability(availability: ProviderAvailabilitySlot[]) {
    return apiRequest<ProviderProfile>(API_ENDPOINTS.provider.profile, {
      method: "PATCH",
      body: { availability }
    });
  },

  listUpcomingBookings() {
    return apiRequest<BookingItem[]>(API_ENDPOINTS.provider.bookings, {
      params: { page: 1, limit: 50 }
    });
  }
};
