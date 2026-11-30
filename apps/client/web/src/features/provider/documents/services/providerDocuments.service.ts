import { apiRequest, downloadProtectedBlob } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  DocumentRequirementItem,
  ProviderApplicationItem,
  UserDocumentItem
} from "@/types";

export interface ProviderApplicationState {
  application: ProviderApplicationItem;
  missingItems: string[];
  decisionReason?: string | null;
  documents: UserDocumentItem[];
}

export const providerDocumentsService = {
  getRequirements() {
    return apiRequest<{ requirements: DocumentRequirementItem[] }>(
      API_ENDPOINTS.documents.requirements
    );
  },

  getMyDocuments() {
    return apiRequest<{ documents: UserDocumentItem[] }>(
      API_ENDPOINTS.documents.myDocuments
    );
  },

  uploadDocument(
    documentType: string,
    file: File,
    replaceDocumentId?: string | null
  ) {
    const formData = new FormData();
    formData.append("documentType", documentType);
    formData.append("file", file);
    if (replaceDocumentId) {
      formData.append("replaceDocumentId", replaceDocumentId);
    }
    return apiRequest<{ document: UserDocumentItem }>(
      API_ENDPOINTS.documents.upload,
      {
        method: "POST",
        body: formData
      }
    );
  },

  deleteDocument(documentId: string) {
    return apiRequest<null>(API_ENDPOINTS.documents.detail(documentId), {
      method: "DELETE"
    });
  },

  downloadDocument(documentId: string) {
    return downloadProtectedBlob(API_ENDPOINTS.documents.download(documentId));
  },

  getApplication() {
    return apiRequest<ProviderApplicationState>(
      API_ENDPOINTS.provider.application
    );
  },

  saveApplicationDraft(licenseNumber: string, licenseExpiry: string) {
    return apiRequest<ProviderApplicationItem>(
      API_ENDPOINTS.provider.application,
      {
        method: "PUT",
        body: { licenseNumber, licenseExpiry }
      }
    );
  },

  submitApplication() {
    return apiRequest<ProviderApplicationItem>(
      API_ENDPOINTS.provider.applicationSubmit,
      { method: "POST" }
    );
  }
};
