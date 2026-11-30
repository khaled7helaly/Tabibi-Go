import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { BookingItem, BookingRatingItem, TimeProposalItem } from "@/types";

export const patientBookingsService = {
  listBookings(params: { status?: string; page?: number; limit?: number } = {}) {
    return apiRequest<BookingItem[]>(API_ENDPOINTS.patient.bookings, {
      params
    });
  },

  getBookingDetail(bookingId: string) {
    return apiRequest<BookingItem>(API_ENDPOINTS.patient.bookingDetail(bookingId));
  },

  cancelBooking(bookingId: string, reason: string) {
    return apiRequest<BookingItem>(API_ENDPOINTS.patient.cancelBooking(bookingId), {
      method: "PATCH",
      body: { reason }
    });
  },

  rateBooking(bookingId: string, payload: { stars: number; comment?: string }) {
    return apiRequest<BookingRatingItem>(
      API_ENDPOINTS.patient.rateBooking(bookingId),
      {
        method: "POST",
        body: payload
      }
    );
  },

  answerTimeProposal(
    bookingId: string,
    payload: { action: "accept" | "decline" | "cancel"; reason?: string }
  ) {
    return apiRequest<{ booking: BookingItem; proposal: TimeProposalItem }>(
      API_ENDPOINTS.patient.answerTimeProposal(bookingId),
      {
        method: "PATCH",
        body: payload
      }
    );
  }
};
