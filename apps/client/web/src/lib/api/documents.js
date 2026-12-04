/**
 * Document Upload API Client
 *
 * Uses the backend proxy upload route (POST /api/v1/documents/proxy-upload).
 * The backend receives the file, uploads it server-side to Cloudflare R2,
 * and persists the metadata in MongoDB. This avoids CORS issues that occur
 * when the browser attempts to PUT directly to the R2 presigned URL.
 */

import { apiRequest } from './client';

const DOCUMENTS_BASE = '/documents';

/**
 * Upload a document via the backend proxy.
 * Sends multipart/form-data to POST /api/v1/documents/proxy-upload.
 * The backend uploads to R2 and returns the saved document record.
 *
 * @param {File} file - The file to upload
 * @param {{ documentType: string, onProgress?: (percent: number) => void }} options
 */
export async function uploadDocument(file, { documentType, onProgress } = {}) {
  if (!file) throw new Error('No file provided.');

  const formData = new FormData();
  formData.append('file', file);
  formData.append('documentType', documentType || 'general');

  // Use XMLHttpRequest for progress tracking
  const data = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded * 100) / e.total));
        }
      });
    }

    xhr.addEventListener('load', () => {
      let parsed;
      try {
        parsed = JSON.parse(xhr.responseText);
      } catch {
        reject(new Error(`Upload failed: unexpected response (HTTP ${xhr.status})`));
        return;
      }
      if (xhr.status >= 200 && xhr.status < 300 && parsed.success) {
        resolve(parsed);
      } else {
        reject(new Error(parsed.message || `Upload failed with status ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
    xhr.addEventListener('abort', () => reject(new Error('Upload aborted')));

    // The API base URL (/api/v1) is rewritten by Next.js to the backend
    xhr.open('POST', '/api/v1/documents/proxy-upload');

    // Include credentials (session cookies) so the backend authenticate middleware accepts the request
    xhr.withCredentials = true;

    // Do NOT set Content-Type — the browser sets it automatically with the correct boundary for multipart
    xhr.send(formData);
  });

  const doc = data.data?.document;
  if (!doc) throw new Error('Upload succeeded but no document record was returned.');

  return {
    documentId: doc.id || doc._id,
    originalFileName: doc.originalFileName,
    mimeType: doc.mimeType,
    fileSize: doc.fileSize,
    status: doc.status,
  };
}

/**
 * Get document metadata
 * GET /api/v1/documents/:documentId
 */
export async function getDocumentMetadata(documentId) {
  const response = await apiRequest(`${DOCUMENTS_BASE}/${documentId}`, {
    method: 'GET',
  });

  if (!response?.success || !response?.data) {
    throw new Error('Failed to get document metadata');
  }

  return response.data;
}

/**
 * Get presigned download URL
 * GET /api/v1/documents/:documentId/download-url
 */
export async function getDocumentDownloadUrl(documentId) {
  const response = await apiRequest(`${DOCUMENTS_BASE}/${documentId}/download-url`, {
    method: 'GET',
  });

  if (!response?.success || !response?.data) {
    throw new Error('Failed to get download URL');
  }

  return response.data.url;
}

/**
 * Delete document
 * DELETE /api/v1/documents/:documentId
 */
export async function deleteDocument(documentId) {
  const response = await apiRequest(`${DOCUMENTS_BASE}/${documentId}`, {
    method: 'DELETE',
  });

  if (!response?.success) {
    throw new Error('Failed to delete document');
  }

  return response;
}
