/**
 * src/components/layout/DashboardLayout.tsx
 * ------------------------------------------------------------------
 * The dashboard shell: an animated sidebar rail (264px ⇄ 72px) beside a sticky
 * glass top bar and a scrollable content area.
 *
 *  · One animated box owns the width, so nothing jumps while it transitions.
 *  · Below 1024px the rail becomes an off-canvas drawer opened from the top bar.
 *  · Breadcrumbs, the sidebar, the mobile drawer and the command palette all
 *    read from the single `nav-config`.
 *  · The skip link stays the first focusable element and targets the
 *    `#main-content` landmark.
 */

import { useState, type CSSProperties } from 'react'
import { ChevronRight, Menu, PanelLeft } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet'
import { useAuth } from '@/hooks/useAuth'
import { useCommandPalette } from '@/hooks/useCommandPalette'
import { useDocumentRole } from '@/hooks/useDocumentRole'
import {
  SIDEBAR_WIDTH_COLLAPSED,
  SIDEBAR_WIDTH_EXPANDED,
  useSidebarCollapsed,
} from '@/hooks/useSidebarCollapsed'
import { cn } from '@/lib/utils'
import { ROUTES } from '@/routes/paths'

import { AppSidebar } from './AppSidebar'
import { CommandPalette } from './CommandPalette'
import { ConsoleActions } from './ConsoleActions'
import { findNavItem } from './nav-config'
import { SkipToContent } from './SkipToContent'

export function DashboardLayout() {
  const { user } = useAuth()
  const location = useLocation()
  const { collapsed, toggle } = useSidebarCollapsed()
  const { open: paletteOpen, setOpen: setPaletteOpen } = useCommandPalette()
  const [drawerOpen, setDrawerOpen] = useState(false)

  useDocumentRole(user?.role)

  const width = collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED
  const current = findNavItem(location.pathname)

  return (
    <div className="min-h-screen bg-background">
      <SkipToContent />

      {/* ── Desktop rail ──────────────────────────────────────────────── */}
      <aside
        id="console-sidebar"
        style={{ width }}
        aria-label="Console navigation"
        className="animate-slide-in-shell rtl:[--slide-from:24px] fixed inset-y-0 start-0 z-40 hidden overflow-hidden border-e border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block"
      >
        <AppSidebar collapsed={collapsed} onToggleCollapsed={toggle} />
      </aside>

      {/* ── Mobile drawer ─────────────────────────────────────────────── */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="[&>button]:hidden">
          <SheetTitle className="sr-only">Console navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Jump to a module of the Tabibi Go console.
          </SheetDescription>
          {/* Cancels the sheet's own padding so the rail stays full-bleed. */}
          <div className="-m-6 flex flex-1 flex-col">
            <AppSidebar
              collapsed={false}
              onToggleCollapsed={() => setDrawerOpen(false)}
              onNavigate={() => setDrawerOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>

      {/* ── Content column ────────────────────────────────────────────── */}
      <div
        style={{ '--sidebar-width': `${width}px` } as CSSProperties}
        className="lg:ps-[var(--sidebar-width)] transition-[padding] duration-200 ease-out motion-reduce:transition-none"
      >
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-[var(--glass)] backdrop-blur-md">
          <div className="flex h-16 items-center gap-2 px-4 sm:px-6 lg:px-8">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="rounded-full lg:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
              aria-expanded={drawerOpen}
              aria-controls="console-sidebar"
            >
              <Menu aria-hidden="true" className="h-5 w-5" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="hidden rounded-full lg:inline-flex"
              onClick={toggle}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              aria-keyshortcuts="Control+B Meta+B"
            >
              <PanelLeft aria-hidden="true" className="h-4 w-4" />
            </Button>

            <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
              <ol className="flex items-center gap-1.5 text-sm">
                <li className="hidden shrink-0 sm:block">
                  <Link
                    to={ROUTES.root}
                    viewTransition
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Home
                  </Link>
                </li>
                {current && (
                  <>
                    <li aria-hidden="true" className="hidden text-muted-foreground sm:block">
                      <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                    </li>
                    <li className="hidden shrink-0 text-muted-foreground sm:block">
                      {current.group}
                    </li>
                  </>
                )}
                <li aria-hidden="true" className="hidden text-muted-foreground sm:block">
                  <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </li>
                <li aria-current="page" className="truncate font-medium text-foreground">
                  {current?.item.label ?? 'Home'}
                </li>
              </ol>
            </nav>

            <ConsoleActions
              showPrimaryAction={false}
              onOpenPalette={() => setPaletteOpen(true)}
              className={cn('shrink-0')}
            />
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="focus:outline-none">
          <div className="animate-rise-in mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  )
}

export default DashboardLayout
