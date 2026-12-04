import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from '@/i18n/navigation';
import { AUTH_ROUTES } from '../constants';
import { NEEDS_PROVIDER_ROLE, resolveRedirect } from '../utils/resolve-redirect';
import { AUTH_ENDPOINTS, adaptUser } from './auth-endpoints';

const DEFAULT_CLIENT_API_URL = 'http://localhost:5000/api';

/** Reads the current user on the server by forwarding the request cookies to the Client API. */
export async function getServerUser() {
  const baseUrl = (
    process.env.CLIENT_API_URL ||
    process.env.NEXT_PUBLIC_CLIENT_API_URL ||
    DEFAULT_CLIENT_API_URL
  ).replace(/\/+$/, '');
  const cookieHeader = (await cookies()).toString();
  if (!cookieHeader) return null;

  try {
    const response = await fetch(`${baseUrl}${AUTH_ENDPOINTS.getMe.path}`, {
      headers: { cookie: cookieHeader, accept: 'application/json' },
      cache: 'no-store',
    });
    if (!response.ok) return null;
    return adaptUser(await response.json());
  } catch {
    return null;
  }
}

const SESSION_CHECK_TIMEOUT_MS = 8000;

/**
 * Like getServerUser, but tells "signed out" apart from "could not check".
 * state 'ok'          the API answered 200 with a user
 * state 'guest'       no cookie, or the API said 401/403 (the session is really gone)
 * state 'unavailable' timeout, network error, 429 or 5xx: the session may be fine, so do NOT send the person to sign-in
 * One retry for a failed first attempt. Nothing is rendered for 'unavailable' except a retry screen.
 */
export async function getServerSession() {
  const baseUrl = (
    process.env.CLIENT_API_URL ||
    process.env.NEXT_PUBLIC_CLIENT_API_URL ||
    DEFAULT_CLIENT_API_URL
  ).replace(/\/+$/, '');
  const cookieHeader = (await cookies()).toString();
  if (!cookieHeader) return { state: 'guest', user: null };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}${AUTH_ENDPOINTS.getMe.path}`, {
        headers: { cookie: cookieHeader, accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(SESSION_CHECK_TIMEOUT_MS),
      });
      if (response.status === 401 || response.status === 403) return { state: 'guest', user: null };
      if (response.ok) {
        const user = adaptUser(await response.json());
        return user ? { state: 'ok', user } : { state: 'guest', user: null };
      }
      // 429 / 5xx / anything else: try once more, then report unavailable
    } catch {
      // timeout or network error: try once more, then report unavailable
    }
    if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return { state: 'unavailable', user: null };
}

/** Signed-in users never see the auth forms: send them where they belong (no flash of the form). */
export async function redirectSignedInUser({ locale, searchParams = {}, roleStep = false }) {
  const user = await getServerUser();
  if (!user) return;

  const intent = typeof searchParams.intent === 'string' ? searchParams.intent : undefined;
  const returnTo = typeof searchParams.returnTo === 'string' ? searchParams.returnTo : undefined;
  const target = resolveRedirect(user, { intent, returnTo });

  if (target === NEEDS_PROVIDER_ROLE || target === AUTH_ROUTES.role) {
    if (roleStep) return;
    redirect({ href: { pathname: AUTH_ROUTES.role, query: intent ? { intent } : {} }, locale });
  }
  redirect({ href: target, locale });
}
