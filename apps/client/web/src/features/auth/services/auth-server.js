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

  const response = await fetch(`${baseUrl}${AUTH_ENDPOINTS.getMe.path}`, {
    headers: { cookie: cookieHeader, accept: 'application/json' },
    cache: 'no-store',
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error(`Unable to verify the current session (HTTP ${response.status}).`);

  const user = adaptUser(await response.json());
  if (!user) throw new Error('The Client API returned an invalid session response.');
  return user;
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
