import { env } from "@/config/env";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import {
  clearClientSession,
  getStoredAccessToken,
  getStoredRefreshToken,
  saveClientSession
} from "@/lib/auth/session";
import { ApiClientError } from "@/lib/utils/errors";
import type { ApiResponse, AuthTokens, AuthUser } from "@/types";

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
  skipAuth?: boolean;
  retryOnUnauthorized?: boolean;
}

function buildUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${env.clientApiUrl}${normalizedPath}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshSessionTokens(): Promise<boolean> {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) {
    clearClientSession();
    return false;
  }

  try {
    const response = await fetch(buildUrl(API_ENDPOINTS.auth.refresh), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken })
    });

    if (!response.ok) {
      clearClientSession();
      return false;
    }

    const payload = (await response.json()) as ApiResponse<{
      accessToken: string;
      refreshToken: string;
      user: AuthUser;
    }>;

    if (!payload.success || !payload.data?.accessToken) {
      clearClientSession();
      return false;
    }

    const tokens: AuthTokens = {
      accessToken: payload.data.accessToken,
      refreshToken: payload.data.refreshToken
    };
    saveClientSession(payload.data.user, tokens);
    return true;
  } catch {
    clearClientSession();
    return false;
  }
}

async function ensureRefreshed(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = refreshSessionTokens().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  try {
    const json = (await response.json()) as Partial<ApiResponse<unknown>>;
    const message =
      json.errors && json.errors.length > 0
        ? json.errors.map((e) => e.message).join(" ")
        : json.message || `Request failed with status ${response.status}`;
    return new ApiClientError(message, response.status, json.code, json.errors);
  } catch {
    return new ApiClientError(
      `Request failed with status ${response.status}`,
      response.status
    );
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const {
    body,
    params,
    headers: customHeaders,
    skipAuth = false,
    retryOnUnauthorized = true,
    ...fetchOptions
  } = options;

  const headers = new Headers(customHeaders);
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  if (!isFormData && body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!skipAuth) {
    const token = getStoredAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(buildUrl(path, params), {
    ...fetchOptions,
    headers,
    body: isFormData
      ? body
      : body !== undefined
        ? JSON.stringify(body)
        : undefined
  });

  if (response.status === 401 && !skipAuth && retryOnUnauthorized) {
    const refreshed = await ensureRefreshed();
    if (refreshed) {
      return apiRequest<T>(path, { ...options, retryOnUnauthorized: false });
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as ApiResponse<T>;
}

export async function downloadProtectedBlob(path: string): Promise<Blob> {
  const token = getStoredAccessToken();
  const headers = new Headers();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(buildUrl(path), { headers });

  if (response.status === 401) {
    const refreshed = await ensureRefreshed();
    if (refreshed) {
      const nextToken = getStoredAccessToken();
      const retryHeaders = new Headers();
      if (nextToken) retryHeaders.set("Authorization", `Bearer ${nextToken}`);
      const retryResponse = await fetch(buildUrl(path), { headers: retryHeaders });
      if (!retryResponse.ok) {
        throw await parseErrorResponse(retryResponse);
      }
      return retryResponse.blob();
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.blob();
}

export async function serverFetch<T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>,
  revalidate?: number
): Promise<ApiResponse<T> | null> {
  try {
    const fetchOptions: RequestInit =
      revalidate !== undefined
        ? ({ next: { revalidate } } as RequestInit)
        : { cache: "no-store" };
    const response = await fetch(buildUrl(path, params), fetchOptions);
    if (!response.ok) return null;
    return (await response.json()) as ApiResponse<T>;
  } catch {
    return null;
  }
}
