import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { PatientProfile } from "@/types";

export interface PatientProfileEvaluation {
  profile: PatientProfile;
  completeness: number;
  missingFields: string[];
  identityStatus: "none" | "pending" | "verified" | "rejected";
  bookingEligible: boolean;
}

export interface PatientVerificationSubmission {
  _id: string;
  idDocumentUrl: string;
  selfieUrl: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string | null;
  submittedAt: string;
}

export interface PatientVerificationState {
  currentStatus: "none" | "pending" | "verified" | "rejected";
  submissions: PatientVerificationSubmission[];
}

export const patientProfileService = {
  getProfile() {
    return apiRequest<PatientProfileEvaluation>(API_ENDPOINTS.patient.profile);
  },

  updateProfile(payload: Record<string, unknown>) {
    return apiRequest<PatientProfileEvaluation>(API_ENDPOINTS.patient.profile, {
      method: "PATCH",
      body: payload
    });
  },

  getVerifications() {
    return apiRequest<PatientVerificationState>(
      API_ENDPOINTS.patient.verification
    );
  },

  uploadFile(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    return apiRequest<{ fileUrl: string }>(API_ENDPOINTS.uploads.generic, {
      method: "POST",
      body: formData
    });
  },

  submitVerification(payload: { idDocumentUrl: string; selfieUrl: string }) {
    return apiRequest<PatientVerificationSubmission>(
      API_ENDPOINTS.patient.verification,
      {
        method: "POST",
        body: payload
      }
    );
  }
};
