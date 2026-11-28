/**
 * src/components/layout/AdminLayout.tsx
 * ------------------------------------------------------------------
 * Authenticated shell: the Stitch rail (Sidebar) on desktop and tablet, a hamburger
 * drawer on phones, a teal top bar with brand, theme and language switches, the
 * signed-in staff and a sign-out action, plus the routed content area.
 *
 * Sidebar behavior (standing decisions):
 * - desktop (>=1024px): open by default
 * - tablet (768-1023px): collapsed to icons by default
 * - the arrow button toggles open/collapsed and the choice is remembered
 * - phones (<768px): no rail; a hamburger in the top bar opens a slide-in drawer
 * Fully bilingual; the whole layout flips with dir="rtl".
 */

import { Suspense, useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight, Menu } from 'lucide-react'

import { LanguageToggle } from '@/components/layout/LanguageToggle'
import { Sidebar } from '@/components/layout/Sidebar'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { preloadAllRoutes } from '@/lib/routePreload'
import { consumeNavMount, notifyRouteRendered } from '@/lib/viewTransition'
import type { StaffRole } from '@/types/auth'
import { usePageTitle } from '@/lib/usePageTitle'

const ROLE_KEYS: Record<StaffRole, string> = {
  owner: 'owner',
  'super-admin': 'super-admin',
  admin: 'admin',
}

const SIDEBAR_KEY = 'tabibi-admin-sidebar'

/** Mint outline button style for actions sitting on the deep-teal bar. */
const ON_TEAL = 'border-[#55E6AE] bg-transparent text-[#55E6AE]'

export function AdminLayout() {
  usePageTitle()
  const { user, logout } = useAuth()

  // Time-based greeting by the staff member's local clock (5-12 morning, 12-17 afternoon).
  const hour = new Date().getHours()
  const greetKey = hour >= 5 && hour < 12 ? 'account.greetMorning' : hour >= 12 && hour < 17 ? 'account.greetAfternoon' : 'account.greetEvening'
  const { t } = useTranslation()
  const location = useLocation()

  // Collapsed state: remembered in localStorage; first visit defaults to collapsed
  // on tablet widths, open on desktop.
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem(SIDEBAR_KEY)
    if (saved !== null) return saved === 'collapsed'
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(min-width: 768px) and (max-width: 1023px)').matches
    )
  })
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Route changes close the mobile drawer (state adjustment during render,
  // the React-recommended alternative to an effect for this pattern).
  const [lastPath, setLastPath] = useState(location.pathname)
  // True when this page was just animated in by the navigation view transition:
  // its own entry animation must not play a second time for that mount.
  const [skipEnter, setSkipEnter] = useState(false)
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname)
    setSkipEnter(consumeNavMount())
    if (drawerOpen) setDrawerOpen(false)
  }

  // A navigation view transition holds its snapshot until the new page is on screen.
  useEffect(() => {
    notifyRouteRendered()
  }, [location.pathname])

  // After the first screen settles, warm every lazy page in the background so no
  // later navigation waits on a chunk download (the "site freezes on click" feel).
  useEffect(() => {
    const idle = window.setTimeout(() => preloadAllRoutes(), 1500)
    return () => window.clearTimeout(idle)
  }, [])

  const toggleCollapsed = () =>
    setCollapsed((c) => {
      localStorage.setItem(SIDEBAR_KEY, c ? 'open' : 'collapsed')
      return !c
    })

  return (
    <div className="flex min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus-visible:not-sr-only focus-visible:rounded-md focus-visible:bg-primary focus-visible:px-4 focus-visible:py-2 focus-visible:text-sm focus-visible:font-medium focus-visible:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {t('layout.skipToContent')}
      </a>

      {/* Desktop / tablet rail */}
      <aside
        className={cn(
          'relative hidden shrink-0 md:sticky md:top-0 md:h-screen tabibi-sidebar border-e border-[#A8CDD2]/40 text-[#072027] motion-safe:transition-[width] motion-safe:duration-400 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] md:block dark:border-[#1F4E56]/40 dark:text-white',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        <Sidebar collapsed={collapsed} />
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? t('layout.expandSidebar') : t('layout.collapseSidebar')}
          aria-expanded={!collapsed}
          className="absolute -end-3.5 top-20 z-10 flex size-6 items-center justify-center rounded-full border border-[#1F4E56]/40 bg-[#123F46] text-[#55E6AE] shadow-sm transition-colors hover:bg-[#55E6AE] hover:text-[#072027] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#55E6AE]"
        >
          {collapsed ? (
            <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
          ) : (
            <ChevronLeft className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
          )}
        </button>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 motion-safe:animate-[tabibi-overlay-in_200ms_ease-out] md:hidden"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}
      <aside
        inert={!drawerOpen}
        aria-hidden={!drawerOpen}
        className={cn(
          'fixed inset-y-0 start-0 z-50 w-64 tabibi-sidebar border-e border-[#A8CDD2]/40 text-[#072027] motion-safe:transition-transform motion-safe:duration-400 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden dark:border-[#1F4E56]/40 dark:text-white',
          drawerOpen ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full',
        )}
      >
        <Sidebar onNavigate={() => setDrawerOpen(false)} />
      </aside>

      <div className="tabibi-content flex min-w-0 flex-1 flex-col">
        <header className="tabibi-topbar border-b border-[#1F4E56]/40 text-white">
          <div className="flex h-20 items-center justify-between gap-2 px-4 sm:px-6">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className={cn(ON_TEAL, 'hover:bg-[#072027] md:hidden')}
                onClick={() => setDrawerOpen(true)}
                aria-label={t('layout.openMenu')}
                aria-expanded={drawerOpen}
              >
                <Menu className="size-4" aria-hidden="true" />
              </Button>
              <div className="flex items-baseline gap-2">
                <span className="font-heading text-base font-bold text-white">Tabibi Go</span>
                <span className="hidden shrink-0 whitespace-nowrap text-xs text-[#D7ECEF] sm:inline">{t('layout.console')}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <ThemeToggle className={cn(ON_TEAL, 'hover:bg-[#072027]')} />
              <LanguageToggle />
              {user && (
                <Link
                  to="/account"
                  aria-label={t('account.openSettings')}
                  title={t('account.title')}
                  className="hidden rounded-[10px] px-3 py-1 text-end leading-tight transition-colors hover:bg-[#072027] sm:block"
                >
                  <p className="text-sm leading-tight">
                    <span className="text-[#D7ECEF]">{t(greetKey)}, </span>
                    <span className="font-heading font-semibold text-white">{user.name}</span>
                  </p>
                  <p className="text-[11px] text-[#D7ECEF]/80">{t(`roles.${ROLE_KEYS[user.role]}`)}</p>
                </Link>
              )}
              <Button
                variant="dangerOutline"
                size="sm"
                className="transition-colors"
                onClick={() => void logout()}
              >
                {t('common.signOut')}
              </Button>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          key={location.pathname}
          className={cn(
            'flex-1 px-4 py-6 sm:px-6 sm:py-8',
            skipEnter
              ? 'page-enter-skip'
              : 'motion-safe:animate-[tabibi-page-in_240ms_cubic-bezier(0.22,1,0.36,1)]',
          )}
        >
          <Suspense
            fallback={
              <div aria-hidden="true" className="space-y-4">
                <div className="h-8 w-56 animate-pulse rounded-[16px] bg-[#D7ECEF]/70 dark:bg-[#10353C]" />
                <div className="h-40 animate-pulse rounded-[32px] bg-[#D7ECEF]/60 dark:bg-[#10353C]" />
                <div className="h-40 animate-pulse rounded-[32px] bg-[#D7ECEF]/60 dark:bg-[#10353C]" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
