import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { ApiClientError } from "@/lib/utils/errors";
import type { Profession, ProviderProfile } from "@/types";

export const providerProfileService = {
  listProfessions() {
    return apiRequest<{ professions: Profession[] }>(
      API_ENDPOINTS.profiles.professions
    );
  },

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

  createOrUpsertProfile(payload: Record<string, unknown>) {
    return apiRequest<{ profile: ProviderProfile }>(
      API_ENDPOINTS.profiles.provider,
      {
        method: "POST",
        body: payload
      }
    );
  },

  updateProfile(payload: Record<string, unknown>) {
    return apiRequest<ProviderProfile>(API_ENDPOINTS.provider.profile, {
      method: "PATCH",
      body: payload
    });
  },

  uploadPhoto(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    return apiRequest<{ fileUrl: string }>(API_ENDPOINTS.uploads.generic, {
      method: "POST",
      body: formData
    });
  }
};
