/**
 * src/components/auth/AuthGate.tsx
 * ------------------------------------------------------------------
 * Route protection and the shared entry point for the authentication screens.
 *
 * - `AuthGate` guards the application: it renders the right auth screen while a sign-in is in progress
 *   and sends unauthenticated visitors to /login.
 * - `AuthEntry` is the /login route. It shows the password form, or the two-factor step when the backend
 *   asked for it, and bounces already-authenticated users to the dashboard.
 *
 * Both share `useAuthScreen()` so the two-factor screens can never be skipped or duplicated.
 */

import type { ReactNode } from 'react'
import { Link, Navigate } from 'react-router'

import { useTranslation } from 'react-i18next'

import { LoginForm } from './LoginForm'
import { MfaVerifyForm } from './MfaVerifyForm'
import { MfaEnrollForm } from './MfaEnrollForm'
import { useAuth } from '@/hooks/useAuth'
import { LanguageToggle } from '@/components/layout/LanguageToggle'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { usePageTitle } from '@/lib/usePageTitle'

type AuthScreen = 'boot' | 'login' | 'mfa-verify' | 'mfa-enroll' | null

/**
 * Decide which screen the current auth state must show.
 * Returns null when the user is fully authenticated and may see the app.
 */
function useAuthScreen(): AuthScreen {
  const { user, token, isInitialized, mfaRequired, mfaSetupRequired, mfaEnrollComplete } = useAuth()

  if (!isInitialized) return 'boot'
  // A two-factor code is required to finish signing in.
  if (mfaRequired) return 'mfa-verify'
  // First-time two-factor setup, including the recovery-codes screen shown after confirmation.
  if (mfaSetupRequired || mfaEnrollComplete) return 'mfa-enroll'
  if (!user || !token) return 'login'
  return null
}

function AuthBoot() {
  const { t } = useTranslation()
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen w-full items-center justify-center bg-background"
    >
      <div
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary"
      />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  )
}

function Centered({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-4">
      {/* Decorative circles from the Stitch hero: dashed rings + soft filled
          circles. Stitch greens in light mode, white (subtle) in dark mode. */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -start-24 -top-24 size-96 text-[#087C68] opacity-20 dark:text-white dark:opacity-10"
        viewBox="0 0 384 384"
        fill="none"
      >
        <circle cx="192" cy="192" r="150" stroke="currentColor" strokeWidth="1.2" strokeDasharray="18 14" />
        <circle cx="192" cy="192" r="105" stroke="currentColor" strokeWidth="1" strokeOpacity="0.5" />
        <circle cx="60" cy="320" r="42" fill="currentColor" fillOpacity="0.25" />
      </svg>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -end-28 size-[26rem] text-[#087C68] opacity-20 dark:text-white dark:opacity-10"
        viewBox="0 0 416 416"
        fill="none"
      >
        <circle cx="208" cy="208" r="170" stroke="currentColor" strokeWidth="1.2" strokeDasharray="18 14" />
        <circle cx="330" cy="90" r="52" fill="currentColor" fillOpacity="0.2" />
      </svg>
      <div className="fixed inset-x-0 top-0 flex items-center justify-between p-4">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-[24px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#55E6AE]"
          aria-label={`TabibiGo - ${t('layout.console')}`}
        >
          <img src="/brand/tabibigo-wordmark-teal.png" alt="" className="h-10 w-auto object-contain dark:hidden" />
          <img src="/brand/tabibigo-wordmark.png" alt="" className="hidden h-10 w-auto object-contain dark:block" />
        </Link>
        <span className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageToggle />
        </span>
      </div>
      {children}
    </main>
  )
}

interface AuthGateProps {
  children: ReactNode
}

/** Route guard for the authenticated area of the application. */
export function AuthGate({ children }: AuthGateProps) {
  const screen = useAuthScreen()

  if (screen === 'boot') return <AuthBoot />
  if (screen === 'mfa-verify') return <Centered><MfaVerifyForm /></Centered>
  if (screen === 'mfa-enroll') return <Centered><MfaEnrollForm /></Centered>
  if (screen === 'login') return <Navigate to="/login" replace />

  return <>{children}</>
}

/** The /login route. */
export function AuthEntry() {
  usePageTitle('auth.signInTitle')
  const screen = useAuthScreen()

  if (screen === 'boot') return <AuthBoot />
  if (screen === 'mfa-verify') return <Centered><MfaVerifyForm /></Centered>
  if (screen === 'mfa-enroll') return <Centered><MfaEnrollForm /></Centered>
  if (screen === null) return <Navigate to="/" replace />

  return (
    <Centered>
      <LoginForm />
    </Centered>
  )
}

/** Alias kept for callers that prefer an explicit "protected route" name. */
export function ProtectedRoute({ children }: AuthGateProps) {
  return <AuthGate>{children}</AuthGate>
}
