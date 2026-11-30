import { apiRequest, serverFetch } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  Address,
  BookingItem,
  Profession,
  ServiceCategory,
  ServiceItem
} from "@/types";

export interface DiscoverServicesQuery {
  professionId?: string;
  categoryId?: string;
  governorate?: string;
  city?: string;
  search?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  page?: number;
  limit?: number;
}

export interface DirectBookingPayload {
  serviceId: string;
  scheduledAt: string;
  address: Address;
  patientNotes?: string;
}

export const publicServicesService = {
  discover(query: DiscoverServicesQuery = {}) {
    return apiRequest<ServiceItem[]>(API_ENDPOINTS.services.discover, {
      params: { ...query },
      skipAuth: true
    });
  },

  serverDiscover(query: DiscoverServicesQuery = {}) {
    return serverFetch<ServiceItem[]>(API_ENDPOINTS.services.discover, { ...query }, 300);
  },

  getDetail(serviceId: string) {
    return apiRequest<ServiceItem>(API_ENDPOINTS.services.detail(serviceId), {
      skipAuth: true
    });
  },

  serverGetDetail(serviceId: string) {
    return serverFetch<ServiceItem>(API_ENDPOINTS.services.detail(serviceId), undefined, 300);
  },

  listProfessions() {
    return apiRequest<{ professions: Profession[] }>(
      API_ENDPOINTS.profiles.professions,
      { skipAuth: true }
    );
  },

  serverListProfessions() {
    return serverFetch<{ professions: Profession[] }>(
      API_ENDPOINTS.profiles.professions,
      undefined,
      600
    );
  },

  listCategories(professionId?: string) {
    return apiRequest<ServiceCategory[]>(API_ENDPOINTS.services.categories, {
      params: professionId ? { professionId } : undefined,
      skipAuth: true
    });
  },

  createDirectBooking(payload: DirectBookingPayload) {
    return apiRequest<BookingItem>(API_ENDPOINTS.patient.bookings, {
      method: "POST",
      body: payload
    });
  }
};
