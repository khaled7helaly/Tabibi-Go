/**
 * src/lib/api.ts
 * ------------------------------------------------------------------
 * Centralized API client for the Tabibi Go Admin frontend.
 *
 * Security model (matches the backend, see api/docs/AUTHENTICATION-FLOW.md):
 * - The access token is kept IN MEMORY only. It is never written to localStorage or sessionStorage.
 * - The refresh token is an HttpOnly cookie set by the backend; JavaScript can never read it.
 * - The API is always called on the same origin (relative "/api/v1" URLs, proxied in dev by Vite) so
 *   the SameSite=Strict refresh cookie is sent back on POST /auth/refresh.
 *
 * The client transparently handles expired access tokens: on a 401 from a protected endpoint it runs a
 * single refresh (shared by all concurrent callers) and replays the original request once.
 */

import type {
  LoginResponse,
  LoginFormData,
  GetMeResponse,
  GetSessionsResponse,
  RevokeSessionResponse,
  LogoutResponse,
  MfaVerifyResponse,
  MfaEnrollStartResponse,
  MfaEnrollConfirmResponse,
  GenerateRecoveryCodesResponse,
  TokenResponse,
  RefreshTokenResponse,
  StaffRole,
  SessionInfo,
  SessionWithDetails,
  MfaDisableResponse,
} from '@/types/auth'

// ------------------------------------------------------------------
// Configuration
// ------------------------------------------------------------------

// Relative by default: requests go to the same origin and are proxied to the API in development.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

// ------------------------------------------------------------------
// Types
// ------------------------------------------------------------------

export interface ApiError {
  status: 'error'
  message: string
  statusCode?: number
}

// Endpoints that never carry (or need) an access token. A 401 here is a real answer (bad credentials,
// wrong code, expired challenge), not an expired session, so we must not try to refresh.
const PUBLIC_ENDPOINTS = new Set<string>([
  '/auth/login',
  '/auth/refresh',
  '/auth/mfa/verify',
  '/auth/mfa/enroll/start',
  '/auth/mfa/enroll/confirm',
])

// ------------------------------------------------------------------
// Access token (in memory only)
// ------------------------------------------------------------------

let accessToken: string | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

// ------------------------------------------------------------------
// Session-expired handler
// ------------------------------------------------------------------

let unauthorizedHandler: (() => void) | null = null

/**
 * Register a callback fired when a protected request fails and the session cannot be refreshed
 * (refresh token expired/revoked). The provider uses it to clear auth state and send the user to login.
 */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

/**
 * Fire the registered session-expired handler. Used by the RTK Query data layer
 * (`store/baseApi.ts`): when a protected request 401s and the refresh cookie is dead, the app must
 * clear auth state and return to login — the same reaction `request()` performs for the auth client.
 */
export function notifyUnauthorized() {
  unauthorizedHandler?.()
}

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

/** Read a JSON body without throwing on empty responses (e.g. 204). */
async function parseBody(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text()
  if (!text) return {}
  try {
    return JSON.parse(text) as Record<string, unknown>
  } catch {
    return {}
  }
}

function toApiError(response: Response, body: Record<string, unknown>): ApiError {
  return {
    status: 'error',
    message: typeof body.message === 'string' && body.message ? body.message : 'An unexpected error occurred',
    statusCode: response.status,
  }
}

/** Best-effort message extraction for any thrown value (ApiError, Error, ...). */
export function getApiErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message: unknown }).message
    if (typeof message === 'string' && message) return message
  }
  return 'Something went wrong. Please try again.'
}

// ------------------------------------------------------------------
// Refresh (single-flight)
// ------------------------------------------------------------------

// While a refresh is in flight every caller shares this promise, so concurrent 401s trigger ONE
// network request. Rotating the refresh token twice with the same cookie would look like token reuse
// to the backend and revoke the whole session.
let refreshPromise: Promise<RefreshTokenResponse> | null = null

async function performRefresh(): Promise<RefreshTokenResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  })
  const body = await parseBody(response)
  if (!response.ok) {
    accessToken = null
    throw toApiError(response, body)
  }
  const data = body as unknown as RefreshTokenResponse
  accessToken = data.token
  return data
}

/**
 * Exchange the HttpOnly refresh cookie for a new access token (and a rotated refresh cookie).
 * Safe to call concurrently: all callers await the same in-flight request.
 */
export function refreshAccessToken(): Promise<RefreshTokenResponse> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

// ------------------------------------------------------------------
// Core request
// ------------------------------------------------------------------

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const isPublic = PUBLIC_ENDPOINTS.has(endpoint)

  const send = async (): Promise<Response> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (options.headers) Object.assign(headers, options.headers as Record<string, string>)
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`

    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include', // send/receive the refresh cookie
    })
  }

  let response = await send()

  // Expired access token: refresh once, then replay the original request exactly once.
  if (response.status === 401 && !isPublic) {
    try {
      await refreshAccessToken()
      response = await send()
    } catch {
      unauthorizedHandler?.()
      throw toApiError(response, await parseBody(response))
    }
  }

  const body = await parseBody(response)

  if (!response.ok) {
    if (response.status === 401 && !isPublic) unauthorizedHandler?.()
    throw toApiError(response, body)
  }

  return body as unknown as T
}

// ------------------------------------------------------------------
// API client
// ------------------------------------------------------------------

class ApiClient {
  // ---- Auth ----

  /** POST /auth/login */
  login(data: LoginFormData): Promise<LoginResponse> {
    return request<LoginResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) })
  }

  /** POST /auth/refresh — rotate the session using the HttpOnly cookie (single-flight). */
  refreshToken(): Promise<RefreshTokenResponse> {
    return refreshAccessToken()
  }

  /** GET /auth/me */
  getMe(): Promise<GetMeResponse> {
    return request<GetMeResponse>('/auth/me', { method: 'GET' })
  }

  /** PATCH /auth/change-password */
  changePassword(currentPassword: string, newPassword: string, newPasswordConfirm: string): Promise<TokenResponse> {
    return request<TokenResponse>('/auth/change-password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword, newPasswordConfirm }),
    })
  }

  /** POST /auth/logout */
  logout(): Promise<LogoutResponse> {
    return request<LogoutResponse>('/auth/logout', { method: 'POST' })
  }

  /** POST /auth/logout-all */
  logoutAll(): Promise<LogoutResponse> {
    return request<LogoutResponse>('/auth/logout-all', { method: 'POST' })
  }

  /** GET /auth/sessions */
  getSessions(): Promise<GetSessionsResponse> {
    return request<GetSessionsResponse>('/auth/sessions', { method: 'GET' })
  }

  /** DELETE /auth/sessions/:id */
  revokeSession(sessionId: string): Promise<RevokeSessionResponse> {
    return request<RevokeSessionResponse>(`/auth/sessions/${sessionId}`, { method: 'DELETE' })
  }

  // ---- MFA ----

  /**
   * POST /auth/mfa/verify — second login step.
   * Send either the 6-digit TOTP `code` or a `recoveryCode`, never both.
   */
  verifyMfa(mfaToken: string, code?: string, recoveryCode?: string): Promise<MfaVerifyResponse> {
    const body = recoveryCode ? { mfaToken, recoveryCode } : { mfaToken, code }
    return request<MfaVerifyResponse>('/auth/mfa/verify', { method: 'POST', body: JSON.stringify(body) })
  }

  /** POST /auth/mfa/enroll/start */
  startMfaEnrollment(mfaToken: string): Promise<MfaEnrollStartResponse> {
    return request<MfaEnrollStartResponse>('/auth/mfa/enroll/start', {
      method: 'POST',
      body: JSON.stringify({ mfaToken }),
    })
  }

  /** POST /auth/mfa/enroll/confirm */
  confirmMfaEnrollment(mfaToken: string, code: string): Promise<MfaEnrollConfirmResponse> {
    return request<MfaEnrollConfirmResponse>('/auth/mfa/enroll/confirm', {
      method: 'POST',
      body: JSON.stringify({ mfaToken, code }),
    })
  }

  /** POST /auth/mfa/disable (requires the current password again) */
  disableMfa(currentPassword: string, code?: string, recoveryCode?: string): Promise<MfaDisableResponse> {
    const body = recoveryCode ? { currentPassword, recoveryCode } : { currentPassword, code }
    return request<MfaDisableResponse>('/auth/mfa/disable', { method: 'POST', body: JSON.stringify(body) })
  }

  /** POST /auth/mfa/recovery-codes (requires the current password again) */
  generateRecoveryCodes(currentPassword: string, code: string): Promise<GenerateRecoveryCodesResponse> {
    return request<GenerateRecoveryCodesResponse>('/auth/mfa/recovery-codes', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, code }),
    })
  }
}

// ------------------------------------------------------------------
// Default client instance
// ------------------------------------------------------------------

export const api = new ApiClient()

// ------------------------------------------------------------------
// Session policy (mirrors backend constants/security.js SESSION_POLICY)
// ------------------------------------------------------------------

/**
 * Maximum session length per role (hours). Used to derive a display-only `endsAt` for sessions that
 * come from login responses (the sessions list endpoint already returns it).
 * - owner: 8 hours
 * - super-admin: 12 hours
 * - admin: 12 hours
 */
const SESSION_MAX_HOURS: Record<StaffRole, number> = {
  owner: 8,
  'super-admin': 12,
  admin: 12,
}

export function computeSessionEndsAt(session: SessionInfo, role: StaffRole): string {
  const maxHours = SESSION_MAX_HOURS[role] || 8
  const createdAt = new Date(session.createdAt)
  return new Date(createdAt.getTime() + maxHours * 60 * 60 * 1000).toISOString()
}

export function enrichSession(session: SessionInfo, role: StaffRole, isCurrent = false): SessionWithDetails {
  return {
    ...session,
    endsAt: computeSessionEndsAt(session, role),
    current: isCurrent,
  }
}
