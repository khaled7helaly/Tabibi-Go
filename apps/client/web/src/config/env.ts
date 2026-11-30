export const env = {
  clientApiUrl: (
    process.env.NEXT_PUBLIC_CLIENT_API_URL || "http://localhost:5000/api"
  ).replace(/\/+$/, ""),
  appName: process.env.NEXT_PUBLIC_APP_NAME || "Tabibi Go",
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
} as const;

/**
 * Resolves relative asset paths (e.g. `/uploads/...`) served by the Client Express API.
 */
export function resolveApiAssetUrl(pathOrUrl?: string | null): string | null {
  if (!pathOrUrl) return null;
  if (/^https?:\/\//i.test(pathOrUrl) || pathOrUrl.startsWith("data:")) {
    return pathOrUrl;
  }
  const origin = env.clientApiUrl.replace(/\/api(\/v\d+)?$/, "");
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${origin}${normalized}`;
}
