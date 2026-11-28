/**
 * src/lib/format.ts
 * ------------------------------------------------------------------
 * Display formatting shared by every feature.
 *
 * Money rule (backend SCHEMA.md §6 / constants/money.js): balances and every
 * ledger/top-up amount are INTEGER PIASTRES (1 EGP = 100 piastres). Booking
 * prices and catalog price references are EGP. Never mix the two helpers.
 *
 * Dates are ISO strings from the API; the console shows them in Africa/Cairo,
 * matching the backend (utils/time.js, utils/reportRange.js).
 */

import i18n from '@/i18n'


const CAIRO = 'Africa/Cairo'

// Formatters follow the UI language (i18n): Arabic gets ar-EG (Arabic-Indic digits
// and Arabic month names), English keeps the original en-EG/en-GB formats.
const locale = () => (i18n.language === 'ar' ? 'ar-EG' : 'en-EG')
const dateLocale = () => (i18n.language === 'ar' ? 'ar-EG' : 'en-GB')
const relativeLocale = () => (i18n.language === 'ar' ? 'ar' : 'en')

const egp = () =>
  new Intl.NumberFormat(locale(), {
    style: 'currency',
    currency: 'EGP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const number = () => new Intl.NumberFormat(locale())

// ------------------------------------------------------------------
// Money
// ------------------------------------------------------------------

/** Format an integer piastres amount as EGP (e.g. 20000 -> "EGP 200.00"). */
export function formatPiastres(piastres: number | null | undefined): string {
  if (piastres === null || piastres === undefined) return '—'
  return egp().format(piastres / 100)
}

/** Format an amount that is already in EGP (booking price, priceReference). */
export function formatEgp(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '—'
  return egp().format(amount)
}

/** Piastres -> a plain decimal string, for prefilling an input (no currency symbol). */
export function piastresToEgpInput(piastres: number | null | undefined): string {
  if (piastres === null || piastres === undefined) return ''
  return (piastres / 100).toFixed(2)
}

/** A signed amount (ledger entries are positive credits, negative debits). */
export function formatSignedPiastres(piastres: number): string {
  const sign = piastres > 0 ? '+' : piastres < 0 ? '−' : ''
  return `${sign}${egp().format(Math.abs(piastres) / 100)}`
}

// ------------------------------------------------------------------
// Numbers
// ------------------------------------------------------------------

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return number().format(value)
}

// ------------------------------------------------------------------
// Dates & times (Africa/Cairo)
// ------------------------------------------------------------------

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat(dateLocale(), { timeZone: CAIRO, day: '2-digit', month: 'short', year: 'numeric' }).format(
    new Date(iso),
  )
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat(dateLocale(), {
    timeZone: CAIRO,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat(dateLocale(), { timeZone: CAIRO, hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

/** "in 3 hours", "2 days ago" — used for queue ageing ("oldest waiting since ..."). */
export function formatRelative(iso: string | null | undefined): string {
  if (!iso) return '—'
  const diffMs = Date.now() - new Date(iso).getTime()
  const past = diffMs >= 0
  const abs = Math.abs(diffMs)
  const minutes = Math.round(abs / 60000)
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 525600],
    ['month', 43200],
    ['day', 1440],
    ['hour', 60],
    ['minute', 1],
  ]
  const rtf = new Intl.RelativeTimeFormat(relativeLocale(), { numeric: 'auto' })
  for (const [unit, perUnit] of units) {
    if (minutes >= perUnit || unit === 'minute') {
      const value = Math.round(minutes / perUnit)
      return rtf.format(past ? -value : value, unit)
    }
  }
  return 'just now'
}

/** Whole years since a date of birth (for the verification queue). */
export function ageFromDob(iso: string | null | undefined): number | null {
  if (!iso) return null
  const dob = new Date(iso)
  if (Number.isNaN(dob.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - dob.getFullYear()
  const monthDiff = now.getMonth() - dob.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) age -= 1
  return age
}

// ------------------------------------------------------------------
// Egypt calendar dates (YYYY-MM-DD), for the report range pickers
// ------------------------------------------------------------------

const YMD = new Intl.DateTimeFormat('en-CA', { timeZone: CAIRO, year: 'numeric', month: '2-digit', day: '2-digit' })

/** Today in Cairo as YYYY-MM-DD. */
export function cairoToday(): string {
  return YMD.format(new Date())
}

/** Plain calendar arithmetic on a YYYY-MM-DD date. */
export function addDaysYmd(ymd: string, n: number): string {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** Whole days between two YYYY-MM-DD dates (b - a). */
export function daysBetweenYmd(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000)
}

// ------------------------------------------------------------------
// Text
// ------------------------------------------------------------------

/** "under_review" -> "Under review". */
export function humanize(value: string): string {
  return value.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
}

/** Mask a phone the same way the backend does (utils/maskPhone.js) as a client-side fallback. */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone || typeof phone !== 'string') return '—'
  if (phone.length <= 8) return '*'.repeat(phone.length)
  return `${phone.slice(0, 5)}${'*'.repeat(phone.length - 8)}${phone.slice(-3)}`
}
