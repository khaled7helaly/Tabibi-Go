import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { NotificationItem } from "@/types";

export const providerNotificationsService = {
  list(params: { page?: number; limit?: number; unreadOnly?: boolean } = {}) {
    return apiRequest<NotificationItem[]>(API_ENDPOINTS.notifications.list, {
      params
    });
  },

  markRead(id: string) {
    return apiRequest<NotificationItem>(
      API_ENDPOINTS.notifications.markRead(id),
      { method: "PATCH" }
    );
  },

  markAllRead() {
    return apiRequest<null>(API_ENDPOINTS.notifications.markAllRead, {
      method: "PATCH"
    });
  }
};
