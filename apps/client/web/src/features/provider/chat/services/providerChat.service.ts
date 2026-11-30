import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { ApiClientError } from "@/lib/utils/errors";
import { providerBookingsService } from "@/features/provider/bookings/services/providerBookings.service";
import type { BookingItem } from "@/types";

export interface ProviderChatMessage {
  _id: string;
  bookingId: string;
  senderId: string;
  senderRole: "patient" | "provider";
  content: string;
  createdAt: string;
}

export const providerChatService = {
  getBookingContext(bookingId: string): Promise<BookingItem> {
    return providerBookingsService.getBookingById(bookingId);
  },

  async fetchMessages(bookingId: string): Promise<{
    messages: ProviderChatMessage[];
    endpointSupported: boolean;
  }> {
    try {
      const res = await apiRequest<ProviderChatMessage[]>(
        API_ENDPOINTS.chat.bookingMessages(bookingId)
      );
      return { messages: res.data || [], endpointSupported: true };
    } catch (error) {
      if (error instanceof ApiClientError && (error.status === 404 || error.status === 501)) {
        return { messages: [], endpointSupported: false };
      }
      throw error;
    }
  },

  sendMessage(bookingId: string, content: string) {
    return apiRequest<ProviderChatMessage>(
      API_ENDPOINTS.chat.bookingMessages(bookingId),
      {
        method: "POST",
        body: { content }
      }
    );
  }
};
