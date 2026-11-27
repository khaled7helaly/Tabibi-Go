/**
 * src/App.tsx
 * ------------------------------------------------------------------
 * Routing:
 * - /login   public entry (password form, or the two-factor step the backend asked for)
 * - /        the authenticated area (guarded by AuthGate + role check), empty dashboard
 * - *        anything else goes to the dashboard, where the guard decides what to show
 */

import { Navigate, Route, Routes } from 'react-router'

import { AuthEntry, AuthGate } from '@/components/auth/AuthGate'
import { RequireRole } from '@/components/auth/guards'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { Dashboard } from '@/pages/Dashboard'
import type { StaffRole } from '@/types/auth'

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
        <Route index element={<Dashboard />} />
        <Route path="dashboard" element={<Dashboard />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
