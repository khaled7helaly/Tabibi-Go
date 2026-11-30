import type { AuthTokens, AuthUser, UserRole } from "@/types";

const STORAGE_KEYS = {
  accessToken: "tabibi_client_access_token",
  refreshToken: "tabibi_client_refresh_token",
  user: "tabibi_client_user"
} as const;

const ROLE_COOKIE_NAME = "tabibi_client_role";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function getDashboardPathForRole(role?: UserRole | null): string {
  if (role === "provider") return "/provider/dashboard";
  return "/patient/dashboard";
}

export function getStoredAccessToken(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(STORAGE_KEYS.accessToken);
}

export function getStoredRefreshToken(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(STORAGE_KEYS.refreshToken);
}

export function getStoredUser(): AuthUser | null {
  if (!isBrowser()) return null;
  const raw = window.localStorage.getItem(STORAGE_KEYS.user);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function saveClientSession(user: AuthUser, tokens: AuthTokens): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEYS.accessToken, tokens.accessToken);
  window.localStorage.setItem(STORAGE_KEYS.refreshToken, tokens.refreshToken);
  window.localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  document.cookie = `${ROLE_COOKIE_NAME}=${user.role}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
}

export function updateStoredUser(user: AuthUser): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  document.cookie = `${ROLE_COOKIE_NAME}=${user.role}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
}

export function clearClientSession(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(STORAGE_KEYS.accessToken);
  window.localStorage.removeItem(STORAGE_KEYS.refreshToken);
  window.localStorage.removeItem(STORAGE_KEYS.user);
  document.cookie = `${ROLE_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

export function decodeJwtPayload<T extends Record<string, unknown>>(
  token: string
): T | null {
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join("")
    );
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}
