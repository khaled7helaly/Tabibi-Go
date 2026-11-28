/**
 * src/lib/useVtNavigate.ts
 * ------------------------------------------------------------------
 * One shared way to move between pages: the same warm cross-fade the sidebar
 * uses (vt-nav), so a route change looks identical whether it starts from the
 * sidebar, a table row, or an action button. Clicking the current page is a
 * no-op, matching the sidebar's rule.
 */

import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { withViewTransition } from '@/lib/viewTransition'

export function useVtNavigate(): (to: string) => void {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return useCallback(
    (to: string) => {
      if (to === pathname) return
      withViewTransition(() => {
        navigate(to)
      }, 'vt-nav', undefined, true)
    },
    [navigate, pathname],
  )
}
