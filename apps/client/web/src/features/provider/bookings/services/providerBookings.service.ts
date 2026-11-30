import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { ApiClientError } from "@/lib/utils/errors";
import type { BookingItem, TimeProposalItem } from "@/types";

export const providerBookingsService = {
  listBookings(params: { status?: string; page?: number; limit?: number } = {}) {
    return apiRequest<BookingItem[]>(API_ENDPOINTS.provider.bookings, {
      params
    });
  },

  async getBookingById(bookingId: string): Promise<BookingItem> {
    let currentPage = 1;
    while (currentPage <= 10) {
      const res = await apiRequest<BookingItem[]>(API_ENDPOINTS.provider.bookings, {
        params: { page: currentPage, limit: 50 }
      });
      const match = (res.data || []).find((b) => b._id === bookingId);
      if (match) return match;
      if (!res.pagination || currentPage >= res.pagination.pages) break;
      currentPage += 1;
    }
    throw new ApiClientError("Booking not found.", 404);
  },

  acceptBooking(bookingId: string) {
    return apiRequest<BookingItem>(API_ENDPOINTS.provider.acceptBooking(bookingId), {
      method: "PATCH"
    });
  },

  rejectBooking(bookingId: string, reason: string) {
    return apiRequest<BookingItem>(API_ENDPOINTS.provider.rejectBooking(bookingId), {
      method: "PATCH",
      body: { reason }
    });
  },

  startBooking(bookingId: string) {
    return apiRequest<BookingItem>(API_ENDPOINTS.provider.startBooking(bookingId), {
      method: "PATCH"
    });
  },

  completeBooking(bookingId: string) {
    return apiRequest<BookingItem>(
      API_ENDPOINTS.provider.completeBooking(bookingId),
      { method: "PATCH" }
    );
  },

  cancelBooking(bookingId: string, reason: string) {
    return apiRequest<BookingItem>(API_ENDPOINTS.provider.cancelBooking(bookingId), {
      method: "PATCH",
      body: { reason }
    });
  },

  proposeTime(bookingId: string, scheduledAt: string) {
    return apiRequest<TimeProposalItem>(
      API_ENDPOINTS.provider.proposeTime(bookingId),
      {
        method: "POST",
        body: { scheduledAt }
      }
    );
  }
};
