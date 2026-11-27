/**
 * src/components/layout/AdminLayout.tsx
 * ------------------------------------------------------------------
 * Minimal authenticated shell: a top bar with the console name, the signed-in staff and a sign-out
 * action, plus a content area rendered through <Outlet />.
 */

import { Outlet } from 'react-router'

import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import type { StaffRole } from '@/types/auth'

const ROLE_LABELS: Record<StaffRole, string> = {
  owner: 'Owner',
  'super-admin': 'Super Admin',
  admin: 'Admin',
}

export function AdminLayout() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus-visible:not-sr-only focus-visible:rounded-md focus-visible:bg-primary focus-visible:px-4 focus-visible:py-2 focus-visible:text-sm focus-visible:font-medium focus-visible:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        Skip to main content
      </a>
      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold">Tabibi Go</span>
            <span className="text-xs text-muted-foreground">Admin Console</span>
          </div>

          <div className="flex items-center gap-4">
            {user && (
              <div className="text-right leading-tight">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">{ROLE_LABELS[user.role]}</p>
              </div>
            )}
            <Button variant="outline" size="sm" onClick={() => void logout()}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
