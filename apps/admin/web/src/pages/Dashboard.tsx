/**
 * src/pages/Dashboard.tsx
 * ------------------------------------------------------------------
 * Empty authenticated landing page. This is intentionally a placeholder: it proves the whole
 * authentication journey works and gives future features a place to live.
 */

import { useAuth } from '@/hooks/useAuth'

export function Dashboard() {
  const { user } = useAuth()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {user ? `Welcome back, ${user.name}.` : 'Welcome back.'}
        </p>
      </div>

      <div className="rounded-lg border border-dashed bg-card p-12 text-center">
        <p className="text-sm text-muted-foreground">This area is ready for future dashboard features.</p>
      </div>
    </div>
  )
}
