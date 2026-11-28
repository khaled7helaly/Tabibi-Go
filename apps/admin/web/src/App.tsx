/**
 * src/App.tsx
 * ------------------------------------------------------------------
 * Routing:
 * - /login   public entry (password form, or the two-factor step the backend asked for)
 * - /        the authenticated area (guarded by AuthGate + role check), sidebar shell
 * - *        anything else goes to the dashboard, where the guard decides what to show
 *
 * Every feature route repeats the SAME role/permission rule as the sidebar item
 * (components/layout/nav.ts) and the backend guard, so a hidden link is never the
 * only protection. Placeholder pages are replaced by real feature screens patch by patch.
 */

import { lazy } from 'react'

import { Navigate, Route, Routes } from 'react-router'

import { AuthEntry, AuthGate } from '@/components/auth/AuthGate'
import { RequirePermission, RequireRole } from '@/components/auth/guards'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { PAGE_LOADERS } from '@/lib/routePreload'
import type { StaffRole } from '@/types/auth'

// Pages are lazy-loaded per route so the first paint only downloads the shell.
// The loaders live in routePreload.ts, which also warms them on nav hover and idle.
const AccountSettingsPage = lazy(PAGE_LOADERS.account)
const AuditLogsPage = lazy(PAGE_LOADERS.auditLogs)
const BalanceProvidersPage = lazy(PAGE_LOADERS.balance)
const BookingDetailPage = lazy(PAGE_LOADERS.bookingDetail)
const BookingsPage = lazy(PAGE_LOADERS.bookings)
const CommissionPage = lazy(PAGE_LOADERS.commission)
const Dashboard = lazy(PAGE_LOADERS.dashboard)
const LedgerPage = lazy(PAGE_LOADERS.ledger)
const PatientDetailPage = lazy(PAGE_LOADERS.patientDetail)
const PatientsPage = lazy(PAGE_LOADERS.patients)
const ProfessionsPage = lazy(PAGE_LOADERS.professions)
const ProviderApplicationDetailPage = lazy(PAGE_LOADERS.providerApplicationDetail)
const ProviderApplicationsPage = lazy(PAGE_LOADERS.providerApplications)
const ProviderBalancePage = lazy(PAGE_LOADERS.providerBalance)
const ReconciliationPage = lazy(PAGE_LOADERS.reconciliation)
const ReportsPage = lazy(PAGE_LOADERS.reports)
const ServiceAccessDetailPage = lazy(PAGE_LOADERS.serviceAccessDetail)
const ServiceAccessesPage = lazy(PAGE_LOADERS.serviceAccesses)
const ServiceCardsPage = lazy(PAGE_LOADERS.serviceCards)
const ServiceCatalogDetailPage = lazy(PAGE_LOADERS.serviceCatalogDetail)
const ServiceCatalogFormPage = lazy(PAGE_LOADERS.serviceCatalogForm)
const ServiceCatalogPage = lazy(PAGE_LOADERS.serviceCatalog)
const StaffPage = lazy(PAGE_LOADERS.staff)
const StaffChatPage = lazy(PAGE_LOADERS.staffChat)
const TopupsPage = lazy(PAGE_LOADERS.topups)
const VerificationDetailPage = lazy(PAGE_LOADERS.verificationDetail)
const VerificationsPage = lazy(PAGE_LOADERS.verifications)


const ADMIN_ROLES: StaffRole[] = ['owner', 'super-admin', 'admin']

function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<AuthEntry />} />

      {/* Authenticated */}
      <Route
        element={
          <AuthGate>
            <RequireRole roles={ADMIN_ROLES}>
              <AdminLayout />
            </RequireRole>
          </AuthGate>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="account" element={<AccountSettingsPage />} />

        {/* Feature areas (placeholders until each feature patch lands) */}
        <Route
          path="provider-applications"
          element={
            <RequirePermission permission="providers">
              <ProviderApplicationsPage />
            </RequirePermission>
          }
        />
        <Route
          path="provider-applications/:id"
          element={
            <RequirePermission permission="providers">
              <ProviderApplicationDetailPage />
            </RequirePermission>
          }
        />
        <Route
          path="patients"
          element={
            <RequirePermission permission="patients">
              <PatientsPage />
            </RequirePermission>
          }
        />
        <Route
          path="patients/:id"
          element={
            <RequirePermission permission="patients">
              <PatientDetailPage />
            </RequirePermission>
          }
        />
        <Route
          path="patient-verifications"
          element={
            <RequirePermission permission="patients">
              <VerificationsPage />
            </RequirePermission>
          }
        />
        <Route
          path="patient-verifications/:id"
          element={
            <RequirePermission permission="patients">
              <VerificationDetailPage />
            </RequirePermission>
          }
        />
        <Route path="professions" element={<ProfessionsPage />} />
        <Route
          path="service-catalog"
          element={
            <RequirePermission permission="services">
              <ServiceCatalogPage />
            </RequirePermission>
          }
        />
        <Route
          path="service-catalog/new"
          element={
            <RequirePermission permission="services">
              <ServiceCatalogFormPage />
            </RequirePermission>
          }
        />
        <Route
          path="service-catalog/:id"
          element={
            <RequirePermission permission="services">
              <ServiceCatalogDetailPage />
            </RequirePermission>
          }
        />
        <Route
          path="service-catalog/:id/edit"
          element={
            <RequirePermission permission="services">
              <ServiceCatalogFormPage />
            </RequirePermission>
          }
        />
        <Route
          path="service-accesses"
          element={
            <RequirePermission permission="services">
              <ServiceAccessesPage />
            </RequirePermission>
          }
        />
        <Route
          path="service-accesses/:id"
          element={
            <RequirePermission permission="services">
              <ServiceAccessDetailPage />
            </RequirePermission>
          }
        />
        <Route
          path="service-cards"
          element={
            <RequirePermission permission="services">
              <ServiceCardsPage />
            </RequirePermission>
          }
        />
        <Route
          path="balance"
          element={
            <RequirePermission permission="balance">
              <BalanceProvidersPage />
            </RequirePermission>
          }
        />
        <Route
          path="balance/providers/:providerId"
          element={
            <RequirePermission permission="balance">
              <ProviderBalancePage />
            </RequirePermission>
          }
        />
        <Route
          path="balance/top-ups"
          element={
            <RequirePermission permission="balance">
              <TopupsPage />
            </RequirePermission>
          }
        />
        <Route
          path="balance/ledger"
          element={
            <RequirePermission permission="balance">
              <LedgerPage />
            </RequirePermission>
          }
        />
        <Route
          path="balance/reconciliation"
          element={
            <RequirePermission permission="balance">
              <RequireRole roles={['owner', 'super-admin']}>
                <ReconciliationPage />
              </RequireRole>
            </RequirePermission>
          }
        />
        <Route
          path="commission"
          element={
            <RequirePermission permission="commission">
              <CommissionPage />
            </RequirePermission>
          }
        />
        <Route
          path="bookings"
          element={
            <RequirePermission permission="bookings">
              <BookingsPage />
            </RequirePermission>
          }
        />
        <Route
          path="bookings/:id"
          element={
            <RequirePermission permission="bookings">
              <BookingDetailPage />
            </RequirePermission>
          }
        />
        <Route
          path="reports"
          element={
            <RequirePermission permission="reports">
              <ReportsPage />
            </RequirePermission>
          }
        />
        <Route
          path="staff"
          element={
            <RequireRole roles={['owner', 'super-admin']}>
              <StaffPage />
            </RequireRole>
          }
        />
        {/* Demo preview (p30): mock staff chat, approved as a labeled UX preview.
            The backend has no chat API yet, so this route is intentionally
            unguarded and renders fixed sample data only. */}
        <Route path="staff-chat" element={<StaffChatPage />} />
        <Route
          path="audit-logs"
          element={
            <RequireRole roles={['owner']}>
              <AuditLogsPage />
            </RequireRole>
          }
        />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
