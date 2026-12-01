export class ApiError extends Error {
  constructor({ status, code, message, retryAfter, details } = {}) {
    super(message || `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status ?? 0;
    this.code = code ?? null;
    this.retryAfter = retryAfter ?? null;
    this.details = details ?? null;
  }
}

// Same-origin base path. next.config rewrites it to CLIENT_API_URL.
const BASE_PATH = '/api/v1';

function parseRetryAfter(json, response) {
  if (json?.retryAfter) return Number(json.retryAfter);
  const header = Number(response.headers.get('retry-after'));
  return Number.isFinite(header) && header > 0 ? header : null;
}

export async function apiRequest(path, { method = 'GET', body, signal, headers } = {}) {
  let response;
  try {
    response = await fetch(`${BASE_PATH}${path}`, {
      method,
      signal,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: 'Network error' });
  }

  const text = await response.text();
  let json = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      code: json?.code ?? json?.errorCode ?? json?.error?.code ?? null,
      message: json?.message ?? json?.error?.message,
      retryAfter: parseRetryAfter(json, response),
      details: json,
    });
  }

  return json;
}
