/**
 * src/lib/routePreload.ts
 * ------------------------------------------------------------------
 * One home for every lazy page loader plus a data warmer for the nav. App.tsx passes
 * the loaders to React.lazy, and the shell warms them ahead of time: on hover/focus of
 * a nav item, and for everything else during idle time after sign-in. Warming runs the
 * exact same import() the router will run, so the module is already in the browser cache
 * when the route renders and navigation feels instant instead of freezing on a chunk
 * download.
 *
 * The same hover/focus also PREFETCHES the page's data (prefetchRouteData): the exact
 * RTK Query call the page fires on first render, with the exact default filter/page
 * args its useState initialisers produce, so the prefetch lands in the same cache entry
 * the page will read. RTK Query dedupes: with force:false a prefetch is a no-op when
 * the data is already cached, and mutations still invalidate their tags, so admin
 * actions always refetch what they changed.
 */

import { store } from '@/store'
import { auditApi } from '@/features/audit/auditApi'
import { balanceApi } from '@/features/balance/balanceApi'
import { bookingsApi } from '@/features/bookings/bookingsApi'
import { dashboardApi } from '@/features/dashboard/dashboardApi'
import { patientsApi } from '@/features/patients/patientsApi'
import { professionsApi } from '@/features/professions/professionsApi'
import { providersApi } from '@/features/providers/providersApi'
import { reportsApi } from '@/features/reports/reportsApi'
import { servicesApi } from '@/features/services/servicesApi'
import { staffApi } from '@/features/staff/staffApi'
import { addDaysYmd, cairoToday } from '@/lib/format'

export const PAGE_LOADERS = {
  account: () => import('@/pages/account/AccountSettingsPage').then((m) => ({ default: m.AccountSettingsPage })),
  auditLogs: () => import('@/pages/audit/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })),
  balance: () => import('@/pages/balance/BalanceProvidersPage').then((m) => ({ default: m.BalanceProvidersPage })),
  bookingDetail: () => import('@/pages/bookings/BookingDetailPage').then((m) => ({ default: m.BookingDetailPage })),
  bookings: () => import('@/pages/bookings/BookingsPage').then((m) => ({ default: m.BookingsPage })),
  commission: () => import('@/pages/commission/CommissionPage').then((m) => ({ default: m.CommissionPage })),
  dashboard: () => import('@/pages/Dashboard').then((m) => ({ default: m.Dashboard })),
  ledger: () => import('@/pages/balance/LedgerPage').then((m) => ({ default: m.LedgerPage })),
  patientDetail: () => import('@/pages/patients/PatientDetailPage').then((m) => ({ default: m.PatientDetailPage })),
  patients: () => import('@/pages/patients/PatientsPage').then((m) => ({ default: m.PatientsPage })),
  professions: () => import('@/pages/professions/ProfessionsPage').then((m) => ({ default: m.ProfessionsPage })),
  providerApplicationDetail: () =>
    import('@/pages/providers/ProviderApplicationDetailPage').then((m) => ({ default: m.ProviderApplicationDetailPage })),
  providerApplications: () =>
    import('@/pages/providers/ProviderApplicationsPage').then((m) => ({ default: m.ProviderApplicationsPage })),
  providerBalance: () => import('@/pages/balance/ProviderBalancePage').then((m) => ({ default: m.ProviderBalancePage })),
  reconciliation: () => import('@/pages/balance/ReconciliationPage').then((m) => ({ default: m.ReconciliationPage })),
  reports: () => import('@/pages/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })),
  serviceAccessDetail: () =>
    import('@/pages/services/ServiceAccessDetailPage').then((m) => ({ default: m.ServiceAccessDetailPage })),
  serviceAccesses: () => import('@/pages/services/ServiceAccessesPage').then((m) => ({ default: m.ServiceAccessesPage })),
  serviceCards: () => import('@/pages/services/ServiceCardsPage').then((m) => ({ default: m.ServiceCardsPage })),
  serviceCatalogDetail: () =>
    import('@/pages/services/ServiceCatalogDetailPage').then((m) => ({ default: m.ServiceCatalogDetailPage })),
  serviceCatalogForm: () =>
    import('@/pages/services/ServiceCatalogFormPage').then((m) => ({ default: m.ServiceCatalogFormPage })),
  serviceCatalog: () => import('@/pages/services/ServiceCatalogPage').then((m) => ({ default: m.ServiceCatalogPage })),
  staff: () => import('@/pages/staff/StaffPage').then((m) => ({ default: m.StaffPage })),
  staffChat: () => import('@/pages/staff-chat/StaffChatPage').then((m) => ({ default: m.StaffChatPage })),
  topups: () => import('@/pages/balance/TopupsPage').then((m) => ({ default: m.TopupsPage })),
  verificationDetail: () =>
    import('@/pages/patients/VerificationDetailPage').then((m) => ({ default: m.VerificationDetailPage })),
  verifications: () => import('@/pages/patients/VerificationsPage').then((m) => ({ default: m.VerificationsPage })),
}

type PageKey = keyof typeof PAGE_LOADERS

/** Nav path prefix -> the pages reachable from it (list page plus its detail/form pages). */
const ROUTE_PRELOADS: [string, PageKey[]][] = [
  ['/account', ['account']],
  ['/patient-verifications', ['verifications', 'verificationDetail']],
  ['/provider-applications', ['providerApplications', 'providerApplicationDetail']],
  ['/service-catalog', ['serviceCatalog', 'serviceCatalogDetail', 'serviceCatalogForm']],
  ['/service-accesses', ['serviceAccesses', 'serviceAccessDetail']],
  ['/service-cards', ['serviceCards']],
  ['/balance', ['balance', 'providerBalance', 'topups', 'ledger', 'reconciliation']],
  ['/audit-logs', ['auditLogs']],
  ['/commission', ['commission']],
  ['/bookings', ['bookings', 'bookingDetail']],
  ['/dashboard', ['dashboard']],
  ['/patients', ['patients', 'patientDetail']],
  ['/professions', ['professions']],
  ['/reports', ['reports']],
  ['/staff', ['staff']],
  ['/staff-chat', ['staffChat']],
]

/**
 * Nav path prefix -> a warmer for the data the landing page loads on first render.
 * Every args object below mirrors the page's own useState initial values EXACTLY
 * (filter defaults, page 1, page size 20, the catalog's limit 100 lookup, the
 * reports' rolling last-30-days Cairo range), because RTK Query keys its cache on
 * the args: one character off and the prefetch would warm an entry the page never
 * reads. When a page changes its defaults, change them here too.
 */
const ROUTE_DATA_PRELOADS: [string, () => void][] = [
  [
    '/patient-verifications',
    () => {
      void store.dispatch(
        patientsApi.util.prefetch('getVerifications', { status: 'pending', page: 1, limit: 20 }, { force: false }),
      )
    },
  ],
  [
    '/provider-applications',
    () => {
      void store.dispatch(
        providersApi.util.prefetch(
          'getApplications',
          { status: 'all', professionId: 'all', page: 1, limit: 20 },
          { force: false },
        ),
      )
      void store.dispatch(providersApi.util.prefetch('getProfessions', undefined, { force: false }))
    },
  ],
  [
    '/service-catalog',
    () => {
      void store.dispatch(
        servicesApi.util.prefetch(
          'getCatalogItems',
          { isActive: 'all', professionId: 'all', q: '', page: 1, limit: 20 },
          { force: false },
        ),
      )
      void store.dispatch(providersApi.util.prefetch('getProfessions', undefined, { force: false }))
    },
  ],
  [
    '/service-accesses',
    () => {
      void store.dispatch(
        servicesApi.util.prefetch('getCatalogItems', { isActive: 'all', page: 1, limit: 100 }, { force: false }),
      )
      void store.dispatch(
        servicesApi.util.prefetch(
          'getServiceAccesses',
          { status: 'open', catalogId: 'all', page: 1, limit: 20 },
          { force: false },
        ),
      )
    },
  ],
  [
    '/service-cards',
    () => {
      void store.dispatch(
        servicesApi.util.prefetch('getCatalogItems', { isActive: 'all', page: 1, limit: 100 }, { force: false }),
      )
      void store.dispatch(
        servicesApi.util.prefetch(
          'getServiceCards',
          { status: 'all', catalogId: 'all', page: 1, limit: 20 },
          { force: false },
        ),
      )
    },
  ],
  [
    '/balance',
    () => {
      void store.dispatch(
        balanceApi.util.prefetch('getBalanceProviders', { state: 'all', q: '', page: 1 }, { force: false }),
      )
    },
  ],
  [
    '/audit-logs',
    () => {
      void store.dispatch(
        auditApi.util.prefetch('getAuditLogs', { action: '', actor: '', page: 1 }, { force: false }),
      )
    },
  ],
  [
    '/commission',
    () => {
      void store.dispatch(balanceApi.util.prefetch('getCommission', undefined, { force: false }))
    },
  ],
  [
    '/bookings',
    () => {
      void store.dispatch(
        bookingsApi.util.prefetch(
          'getBookings',
          { status: 'all', source: 'all', paymentStatus: 'all', from: '', to: '', sort: 'created_desc', page: 1 },
          { force: false },
        ),
      )
    },
  ],
  [
    '/dashboard',
    () => {
      void store.dispatch(dashboardApi.util.prefetch('getDashboard', undefined, { force: false }))
    },
  ],
  [
    '/patients',
    () => {
      void store.dispatch(
        patientsApi.util.prefetch('getPatients', { identityStatus: 'all', page: 1, limit: 20 }, { force: false }),
      )
    },
  ],
  [
    '/professions',
    () => {
      void store.dispatch(professionsApi.util.prefetch('getProfessionsManage', { active: 'all' }, { force: false }))
    },
  ],
  [
    '/reports',
    () => {
      // The reports page opens on the rolling last 30 days (Cairo dates), grouped by day.
      const range = { from: addDaysYmd(cairoToday(), -29), to: cairoToday() }
      void store.dispatch(reportsApi.util.prefetch('getReportOverview', range, { force: false }))
      void store.dispatch(reportsApi.util.prefetch('getReportBookings', { ...range, groupBy: 'day' }, { force: false }))
      void store.dispatch(reportsApi.util.prefetch('getReportRevenue', { ...range, groupBy: 'day' }, { force: false }))
      void store.dispatch(reportsApi.util.prefetch('getTopServices', { ...range, limit: 10 }, { force: false }))
      void store.dispatch(reportsApi.util.prefetch('getTopProviders', { ...range, limit: 10 }, { force: false }))
    },
  ],
  [
    '/staff',
    () => {
      void store.dispatch(staffApi.util.prefetch('getStaff', { status: 'active' }, { force: false }))
    },
  ],
]

/**
 * Warms the default query data for a nav path, so a click that follows a hover (or
 * keyboard focus) finds the list already in the cache and paints instantly instead of
 * waiting a full API round trip. Safe to call repeatedly: force:false makes a cached
 * entry a no-op (no request fires), and a mutation that invalidates the tag still
 * refetches normally. Best-effort: a failure must never break navigation.
 */
export function prefetchRouteData(to: string): void {
  const hit = ROUTE_DATA_PRELOADS.find(([prefix]) => to === prefix || to.startsWith(`${prefix}/`))
  if (!hit) return
  try {
    hit[1]()
  } catch {
    // ignore - data warming is an optimisation, never a navigation blocker
  }
}

/** Warms the chunks and the default query data for the pages reachable from a nav path. Safe to call repeatedly. */
export function preloadRoute(to: string): void {
  const hit = ROUTE_PRELOADS.find(([prefix]) => to === prefix || to.startsWith(`${prefix}/`))
  if (hit) {
    for (const key of hit[1]) void PAGE_LOADERS[key]().catch(() => {})
  }
  prefetchRouteData(to)
}

/** Warms every lazy page (called once, during idle time after sign-in). */
export function preloadAllRoutes(): void {
  for (const loader of Object.values(PAGE_LOADERS)) void loader().catch(() => {})
}
