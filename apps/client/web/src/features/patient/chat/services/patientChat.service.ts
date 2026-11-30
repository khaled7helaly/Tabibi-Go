import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { ApiClientError } from "@/lib/utils/errors";
import type { BookingItem } from "@/types";

export interface BookingChatMessage {
  _id: string;
  bookingId: string;
  senderId: string;
  senderRole: "patient" | "provider";
  content: string;
  createdAt: string;
}

export const patientChatService = {
  getBookingContext(bookingId: string) {
    return apiRequest<BookingItem>(API_ENDPOINTS.patient.bookingDetail(bookingId));
  },

  async fetchMessages(bookingId: string): Promise<{
    messages: BookingChatMessage[];
    endpointSupported: boolean;
  }> {
    try {
      const res = await apiRequest<BookingChatMessage[]>(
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
    return apiRequest<BookingChatMessage>(
      API_ENDPOINTS.chat.bookingMessages(bookingId),
      {
        method: "POST",
        body: { content }
      }
    );
  }
};
