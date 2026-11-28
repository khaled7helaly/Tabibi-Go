/**
 * src/components/layout/Sidebar.tsx
 * ------------------------------------------------------------------
 * The authenticated area's navigation content: brand mark, the permission-filtered
 * nav items, and the signed-in staff block. Used twice by AdminLayout: as the
 * desktop/tablet rail (which can collapse to icons, state remembered) and inside
 * the mobile drawer. Items come from nav.ts and mirror the backend guards.
 *
 * Collapse motion (p27): every geometric property animates on the SAME 300ms
 * cubic-bezier(0.22,1,0.36,1) track as the rail width, so width, paddings, gaps,
 * label widths, the logo box and the user block glide together instead of
 * snapping. Nothing conditionally unmounts: labels shrink to zero width, the two
 * logo marks and the two user blocks cross-fade inside boxes that animate their
 * size. Paddings carry the icon-centering (expanded: nav px-6 + link px-4 = 40px
 * icon offset; collapsed: nav px-2 + link px-6 = 32px = rail center), which keeps
 * justify-content constant - an instant justify swap was one of the visible jumps.
 *
 * Light mode shares the Home backdrop gradient (.tabibi-sidebar), kept exactly
 * as Home paints it (dark brand teal at the top fading to near-white). Label
 * colors are PER-POSITION (p32): the first ON_DARK_NAV_ITEMS items sit on the
 * dark stops and use white labels with white icons; items at and below the
 * crossover sit on the light stops and use black labels with #072027 icons.
 * The split index is measured against the gradient's fixed pixel stops so every
 * item passes WCAG AA on its own stop. The logo uses the mint wordmark in BOTH
 * themes (the teal wordmark is invisible on dark teal). Dark mode is unchanged
 * (solid dark rail, white labels).
 *
 * RTL: logical properties (border-e, inset start) and flex flip automatically with
 * dir="rtl"; directional icons get rtl:-scale-x-100.
 */

import { useCallback, type MouseEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Stethoscope } from 'lucide-react'

import { NAV_ITEMS } from '@/components/layout/nav'
import { useAccess } from '@/hooks/useAccess'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { preloadRoute } from '@/lib/routePreload'
import { withViewTransition } from '@/lib/viewTransition'

interface SidebarProps {
  /** Icons-only rail (desktop collapsed / tablet default). */
  collapsed?: boolean
  /** Called after a navigation (used to close the mobile drawer). */
  onNavigate?: () => void
}

/** The one motion track every sidebar element animates on (see header comment).
    400ms (--motion-glide): slow enough that expand/collapse clearly reads as a
    glide, fast enough to stay out of the way. */
const GLIDE = 'motion-safe:duration-400 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)]'

/**
 * Nav items whose label sits on the dark upper stops of the light-mode Home
 * gradient use the on-dark scheme (white label, white icon); items at/below
 * this index use the on-light scheme (black label, #072027 icon). Index-based
 * = position-based, so role-filtered lists stay correct while the item order
 * and the gradient's fixed pixel stops stay as measured (rows ~42.5px from a
 * fixed top). Measured on the stops each item actually sits on: worst dark-side
 * item 4.7:1 (white on #507A83), worst light-side item 5.8:1 (black on
 * #628D95) - every label passes WCAG AA and every icon passes 3:1 non-text.
 */
const ON_DARK_NAV_ITEMS = 6

export function Sidebar({ collapsed = false, onNavigate }: SidebarProps) {
  const { hasRole, hasPermission } = useAccess()
  const { user } = useAuth()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()

  // Page-to-page changes cross-fade softly (the old page sinks, the new one rises)
  // instead of swapping instantly; clicking the current page stays a no-op.
  const go = useCallback(
    (to: string) => (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault()
      onNavigate?.()
      if (location.pathname === to) return
      withViewTransition(() => {
        navigate(to)
      }, 'vt-nav', undefined, true)
    },
    [location.pathname, navigate, onNavigate],
  )

  const items = NAV_ITEMS.filter((item) => {
    if (item.roles) return hasRole(item.roles)
    if (item.permission) return hasPermission(item.permission)
    return true
  })

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      {/* Decorative circles from the Stitch hero: a thin dashed ring plus soft
          filled circles, mint on the dark upper stops. */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 end-0 size-[150px] opacity-25"
        viewBox="0 0 160 160"
        fill="none"
      >
        <circle cx="120" cy="40" r="70" stroke="#55E6AE" strokeWidth="1.2" strokeDasharray="18 14" />
        <circle cx="120" cy="40" r="46" stroke="#D7ECEF" strokeWidth="1" strokeOpacity="0.5" />
        <circle cx="30" cy="130" r="16" fill="#D7ECEF" fillOpacity="0.15" />
      </svg>

      {/* Brand: centered in both states. The box animates its size between the
          wordmark (163x36 - medium, per p28: smaller than the original 199x44)
          and the T tile (17x40) while the two marks cross-fade.
          The T is the same wordmark image cropped to its initial glyph only: at
          40px height the image renders 181px wide and the t (with its long
          crossbar) spans the leftmost ~24px before the next letter starts, so
          the tile width is the exact crop - nothing redrawn. */}
      <div className="flex justify-center px-2 pb-4 pt-6">
        <Link
          to="/dashboard"
          onClick={go('/dashboard')}
          onPointerEnter={() => preloadRoute('/dashboard')}
          onFocus={() => preloadRoute('/dashboard')}
          aria-label={`TabibiGo - ${t('nav.dashboard')}`}
          className="flex items-center rounded-[24px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#55E6AE]"
        >
          <span
            className={cn(
              'relative block motion-safe:transition-[width,height]',
              GLIDE,
              collapsed ? 'h-10 w-[17px]' : 'h-9 w-[163px]',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'absolute inset-0 bg-contain bg-center bg-no-repeat motion-safe:transition-opacity',
                GLIDE,
                collapsed ? 'opacity-0' : 'opacity-100',
              )}
              style={{ backgroundImage: "url('/brand/tabibigo-wordmark.png')" }}
            />
            <span
              aria-hidden="true"
              className={cn(
                'absolute inset-0 rounded-lg bg-no-repeat motion-safe:transition-opacity',
                GLIDE,
                collapsed ? 'opacity-100' : 'opacity-0',
              )}
              style={{
                backgroundImage: "url('/brand/tabibigo-wordmark.png')",
                backgroundSize: 'auto 40px',
                backgroundPosition: 'left center',
              }}
            />
          </span>
        </Link>
      </div>

      <nav
        aria-label={t('layout.mainNav')}
        className={cn(
          'flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto motion-safe:transition-[padding]',
          GLIDE,
          collapsed ? 'px-2' : 'px-6',
        )}
      >
        {items.map((item, index) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={go(item.to)}
            onPointerEnter={() => preloadRoute(item.to)}
            onFocus={() => preloadRoute(item.to)}
            aria-label={collapsed ? t(`nav.${item.labelKey}`) : undefined}
            title={collapsed ? t(`nav.${item.labelKey}`) : undefined}
            className={({ isActive }) =>
              cn(
                'flex items-center rounded-[24px] text-[15px] font-semibold tracking-[0.1px] motion-safe:transition-[padding,gap,color,background-color,border-color] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#55E6AE]',
                GLIDE,
                collapsed ? 'gap-0 px-6 py-2.5' : 'gap-2 px-4 py-2',
                isActive
                  ? 'bg-[#55E6AE] text-[#072027] hover:bg-[#55E6AE] hover:text-[#072027]'
                  : cn(
                      'hover:bg-[#D7ECEF] hover:text-[#072027] dark:text-white dark:hover:bg-[#123F46] dark:hover:text-white',
                      index < ON_DARK_NAV_ITEMS ? 'text-white' : 'text-black',
                    ),
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn(
                    'size-4 shrink-0',
                    isActive
                      ? 'text-[#072027]'
                      : index < ON_DARK_NAV_ITEMS
                        ? 'text-white'
                        : 'text-[#072027] dark:text-[#A8CDD2]',
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'overflow-hidden whitespace-nowrap motion-safe:transition-[max-width,opacity]',
                    GLIDE,
                    collapsed ? 'max-w-0 opacity-0' : 'max-w-[170px] opacity-100',
                  )}
                >
                  {t(`nav.${item.labelKey}`)}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Pinned to the bottom: who is signed in, and account settings (self-service
          for every role: the change-password page). The name/role block and the
          collapsed avatar are stacked in one grid cell and cross-fade, so neither
          unmounts and the block height never jumps. */}
      <div
        className={cn(
          'shrink-0 border-t border-[#A8CDD2]/40 motion-safe:transition-[padding] dark:border-[#1F4E56]/40',
          GLIDE,
          collapsed ? 'px-2 py-3' : 'px-6 py-4',
        )}
      >
        {user && (
          <div className="grid pb-3">
            <div
              className={cn(
                'flex justify-center [grid-area:1/1] motion-safe:transition-opacity',
                GLIDE,
                collapsed ? 'opacity-100' : 'pointer-events-none opacity-0',
              )}
            >
              <span
                title={user.name}
                className="flex size-8 items-center justify-center rounded-full bg-[#55E6AE] text-sm font-bold text-[#072027]"
              >
                {user.name.trim().charAt(0)}
              </span>
            </div>
            <div
              className={cn(
                'min-w-0 leading-tight [grid-area:1/1] motion-safe:transition-opacity',
                GLIDE,
                collapsed ? 'pointer-events-none opacity-0' : 'opacity-100',
              )}
            >
              <p className="truncate text-sm font-medium text-black dark:text-white">{user.name}</p>
              <p className="text-xs text-[#072027] dark:text-[#D7ECEF]">{t(`roles.${user.role}`)}</p>
            </div>
          </div>
        )}
        <NavLink
          to="/account"
          onClick={go('/account')}
          onPointerEnter={() => preloadRoute('/account')}
          onFocus={() => preloadRoute('/account')}
          aria-label={collapsed ? t('account.title') : undefined}
          title={collapsed ? t('account.title') : undefined}
          className={({ isActive }) =>
            cn(
              'group flex items-center rounded-[24px] text-[15px] font-semibold tracking-[0.1px] motion-safe:transition-[padding,gap,color,background-color,border-color] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#55E6AE]',
              GLIDE,
              collapsed ? 'gap-0 px-6 py-2.5' : 'gap-2 px-4 py-2',
              isActive
                ? 'bg-[#55E6AE] text-[#072027] hover:bg-[#55E6AE] hover:text-[#072027]'
                : 'text-black hover:bg-[#D7ECEF] hover:text-[#072027] dark:text-white dark:hover:bg-[#123F46] dark:hover:text-white',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Stethoscope
                className={cn(
                  'size-4 shrink-0 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-12 group-hover:scale-110',
                  isActive ? 'text-[#072027]' : 'text-[#072027] dark:text-[#A8CDD2]',
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  'overflow-hidden whitespace-nowrap motion-safe:transition-[max-width,opacity]',
                  GLIDE,
                  collapsed ? 'max-w-0 opacity-0' : 'max-w-[170px] opacity-100',
                )}
              >
                {t('account.title')}
              </span>
            </>
          )}
        </NavLink>
      </div>
    </div>
  )
}
