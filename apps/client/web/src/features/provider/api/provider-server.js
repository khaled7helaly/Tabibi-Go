import 'server-only';
import { cache } from 'react';
import { adaptPublicProvider, adaptPublicProviders } from './adapters';
import { PROVIDER_ENDPOINTS as E } from './provider-endpoints';

/** Public profiles are cached for 5 minutes and tagged, so the API side can revalidate on edits. */
const REVALIDATE_SECONDS = 300;

function apiUrl(path) {
  const base = process.env.CLIENT_API_URL?.replace(/\/$/, '');
  return base ? `${base}${path}` : null;
}

export const getPublicProvider = cache(async (id) => {
  const url = apiUrl(E.publicProvider.path(id));
  if (!url) return null;
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    next: { revalidate: REVALIDATE_SECONDS, tags: [`provider:${id}`] },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Public provider request failed (${response.status})`);
  return adaptPublicProvider(await response.json());
});

/** For the sitemap; an empty list if the endpoint doesn't exist yet. */
export async function getPublicProviders() {
  const url = apiUrl(E.publicProviders.path());
  if (!url) return [];
  try {
    const response = await fetch(url, {
      headers: { accept: 'application/json' },
      next: { revalidate: 3600, tags: ['providers'] },
    });
    return response.ok ? adaptPublicProviders(await response.json()) : [];
  } catch {
    return [];
  }
}
