/**
 * src/lib/queryError.ts
 * ------------------------------------------------------------------
 * Helpers for reading the backend error envelope out of an RTK Query result.
 *
 * The API answers non-2xx with { status: 'fail'|'error', message, code?, details? }
 * (api/ARCHITECTURE.md §4). RTK Query exposes that as `error.data`.
 */

import type { FetchBaseQueryError } from '@reduxjs/toolkit/query'

import type { ApiErrorBody } from '@/types/api'
import { getApiErrorMessage } from '@/lib/api'

function asErrorBody(error: FetchBaseQueryError): ApiErrorBody | null {
  const data = error.data
  if (data && typeof data === 'object' && 'message' in data) {
    return data as ApiErrorBody
  }
  return null
}

/** A human-readable message for any RTK Query error (falls back to a generic sentence). */
export function queryErrorMessage(error: unknown): string {
  if (!error) return 'Something went wrong. Please try again.'
  const rtk = error as FetchBaseQueryError
  if (typeof rtk.status === 'number') {
    const body = asErrorBody(rtk)
    if (body?.message) return body.message
    return `Request failed (${rtk.status}).`
  }
  if (rtk.status === 'FETCH_ERROR') return 'Cannot reach the server. Check your connection and try again.'
  if (rtk.status === 'TIMEOUT_ERROR') return 'The request timed out. Please try again.'
  if (rtk.status === 'PARSING_ERROR') return 'The server returned an unexpected response.'
  // Non-RTK thrown values (e.g. from a mutation's own logic).
  return getApiErrorMessage(error)
}

/** The backend's stable `code` (e.g. NOT_READY_TO_APPROVE, CHANGED_MEANWHILE), or null. */
export function queryErrorCode(error: unknown): string | null {
  if (!error) return null
  const rtk = error as FetchBaseQueryError
  if (typeof rtk.status !== 'number') return null
  return asErrorBody(rtk)?.code ?? null
}

/** The `details[]` the backend attaches to some errors (approve blockers, validation). */
export function queryErrorDetails(error: unknown): string[] {
  if (!error) return []
  const rtk = error as FetchBaseQueryError
  if (typeof rtk.status !== 'number') return []
  return asErrorBody(rtk)?.details ?? []
}

/** HTTP status code of an RTK Query error, or null when it is not an HTTP error. */
export function queryErrorStatus(error: unknown): number | null {
  if (!error) return null
  const rtk = error as FetchBaseQueryError
  return typeof rtk.status === 'number' ? rtk.status : null
}
