/**
 * src/components/layout/AppSidebar.tsx
 * ------------------------------------------------------------------
 * The console navigation rail: expanded (~264px) ⇄ collapsed icon rail (~72px).
 *
 * The width animation lives in DashboardLayout (one animated box, so nothing
 * jumps); this component only renders the rail's contents for a given width.
 * Items always come from `nav-config`, already filtered for the signed-in role,
 * so a hidden module can never be linked.
 *
 * Active item = the curved capsule from `styles/sidebar.css`: a soft pill whose
 * leading corners dissolve into the rail through two concave shoulders, with a
 * circular well behind the active icon. The active state is driven purely by the
 * `aria-current="page"` attribute NavLink already maintains, so it can never
 * fall out of sync with the router. Collapsed items keep their tooltip.
 */

import { Home, LogOut, PanelLeftClose, PanelLeftOpen, Settings, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'

import { Button } from '@/components/ui/button'
import { RoleBadge } from '@/features/dashboard/components/RoleBadge'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { ROUTES } from '@/routes/paths'
import { ROLE_LABELS } from '@/types/enums'

import { BrandLockup, BrandMark } from './BrandMark'
import { filterNavGroups } from './nav-config'

interface AppSidebarProps {
  collapsed: boolean
  onToggleCollapsed: () => void
  /** Optional per-href badges (e.g. the pending provider applications count). */
  counts?: Record<string, number>
  /** Called after any navigation (used to close the mobile drawer). */
  onNavigate?: () => void
  className?: string
}

interface NavRowProps {
  icon: LucideIcon
  label: string
  collapsed: boolean
  /** Optional trailing badge (module lists only). */
  count?: number
}

/**
 * The shared row body: highlight capsule + circular icon well + label. The
 * capsule is painted behind the content (z-index -1) so the concave shoulders
 * can never clip the icon.
 */
function NavRow({ icon: Icon, label, collapsed, count }: NavRowProps) {
  return (
    <>
      <span className="app-nav__pill" aria-hidden="true" />
      <span className="app-nav__icon">
        <Icon aria-hidden="true" />
      </span>
      <span className={cn('app-nav__label', collapsed && 'sr-only')}>{label}</span>
      {!collapsed && count !== undefined && (
        <span className="app-nav__count rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-secondary-foreground">
          {count}
        </span>
      )}
    </>
  )
}

/** Class list shared by every clickable rail row (NavLink and Button alike). */
function navLinkClass(collapsed: boolean, className?: string) {
  return cn(
    'app-nav__link',
    collapsed && 'app-nav__link--collapsed',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2',
    className,
  )
}

export function AppSidebar({
  collapsed,
  onToggleCollapsed,
  counts,
  onNavigate,
  className,
}: AppSidebarProps) {
  const { user, logout } = useAuth()
  const groups = filterNavGroups(user?.role, user?.permissions)
  const initials = user?.name?.charAt(0).toUpperCase() ?? '?'

  return (
    <div
      className={cn(
        'app-sidebar flex h-full flex-col bg-sidebar text-sidebar-foreground',
        className,
      )}
    >
      {/* ── Header: brand lockup (logo only when collapsed) + toggle ────── */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-sidebar-border',
          collapsed ? 'justify-center px-2' : 'gap-2 px-3',
        )}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="group relative grid h-9 w-9 shrink-0 place-items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2"
            aria-label="Expand sidebar"
            aria-expanded={false}
          >
            <BrandMark className="transition-opacity duration-150 group-hover:opacity-0 group-focus-visible:opacity-0" />
            <PanelLeftOpen
              aria-hidden="true"
              className="absolute h-4 w-4 text-sidebar-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            />
          </button>
        ) : (
          <>
            <BrandLockup className="min-w-0 flex-1" onClick={onNavigate} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 rounded-full"
              onClick={onToggleCollapsed}
              aria-label="Collapse sidebar"
              aria-expanded
            >
              <PanelLeftClose aria-hidden="true" className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>

      {/* ── Navigation ─────────────────────────────────────────────────── */}
      <nav
        aria-label="Console modules"
        className={cn('app-nav flex-1 overflow-y-auto', collapsed && 'app-nav--collapsed')}
      >
        {groups.map((group) => (
          <div key={group.label} className="app-nav__group">
            <p className={cn('app-nav__group-label', collapsed && 'sr-only')}>{group.label}</p>

            <ul className="app-nav__list">
              {group.items.map((item) => (
                <li key={item.href} className="app-nav__item group">
                  <NavLink
                    to={item.href}
                    end
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={navLinkClass(collapsed)}
                  >
                    <NavRow
                      icon={item.icon}
                      label={item.label}
                      collapsed={collapsed}
                      count={counts?.[item.href]}
                    />
                  </NavLink>

                  {/* Tooltip — collapsed rail only */}
                  {collapsed && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute start-full top-1/2 z-50 ms-2 -translate-y-1/2 whitespace-nowrap rounded-lg border border-sidebar-border bg-card px-2 py-1 text-xs font-medium text-foreground opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
                    >
                      {item.label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* ── Footer: user chip, settings, logout, back to Home ──────────── */}
      <div className="shrink-0 border-t border-sidebar-border p-2">
        {user && (
          <div
            className={cn(
              'flex items-center rounded-xl p-2',
              collapsed ? 'justify-center' : 'gap-3',
            )}
          >
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground"
              aria-hidden="true"
            >
              {initials}
            </span>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <RoleBadge role={user.role} className="px-1.5 py-0 text-[10px]" />
                  <span className="sr-only">{ROLE_LABELS[user.role]}</span>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="app-nav__list mt-2">
          <NavLink
            to={ROUTES.root}
            end
            onClick={onNavigate}
            title={collapsed ? 'Back to Home' : undefined}
            className={navLinkClass(collapsed)}
          >
            <NavRow icon={Home} label="Back to Home" collapsed={collapsed} />
          </NavLink>

          <Button
            type="button"
            variant="ghost"
            // TODO: no account-settings route exists yet — wire it when it ships.
            disabled
            title="Account settings are not available yet"
            className={navLinkClass(collapsed)}
          >
            <NavRow icon={Settings} label="Settings" collapsed={collapsed} />
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => void logout()}
            className={navLinkClass(collapsed)}
          >
            <NavRow icon={LogOut} label="Sign out" collapsed={collapsed} />
          </Button>
        </div>
      </div>
    </div>
  )
}
