/**
 * Provider photos come from the Client API: either an absolute URL (e.g. a CDN) or a path relative to the API
 * (e.g. "/uploads/avatars/x.webp"), which the browser reaches through the same-origin /api/v1 rewrite.
 * NEXT_PUBLIC_PHOTO_HOSTS lists CDN hosts that next/image may optimize (must match images.remotePatterns).
 */
const OPTIMIZED_HOSTS = (process.env.NEXT_PUBLIC_PHOTO_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);

export function photoSrc(url) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `/api/v1${url.startsWith('/') ? '' : '/'}${url}`;
}

/**
 * Only CDN hosts listed in NEXT_PUBLIC_PHOTO_HOSTS go through the image optimizer.
 * API-relative photos are served as is: the API stores them already resized (512px WebP, see BACKEND_CONTRACT.md).
 */
export function canOptimizePhoto(src) {
  if (!src || src.startsWith('/')) return false;
  try {
    return OPTIMIZED_HOSTS.includes(new URL(src).hostname);
  } catch {
    return false;
  }
}

/** Absolute URL for server-side use (OG image): relative paths are resolved against the Client API. */
export function absolutePhotoUrl(url) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const base = process.env.CLIENT_API_URL?.replace(/\/$/, '');
  return base ? `${base}${url.startsWith('/') ? '' : '/'}${url}` : null;
}
