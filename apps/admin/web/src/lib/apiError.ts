/**
 * src/lib/apiError.ts
 * ------------------------------------------------------------------
 * Pull the server's own message out of an RTK Query error. The Admin API answers
 * errors as { status: 'error', message, code? }; the message is written for staff,
 * so it is shown as-is in a toast (e.g. the 400/409 of a review action).
 */

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = (error as { data?: { message?: unknown } }).data
    if (data && typeof data.message === 'string') return data.message
  }
  return fallback
}
