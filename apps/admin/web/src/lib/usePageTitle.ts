/**
 * src/lib/usePageTitle.ts
 * ------------------------------------------------------------------
 * Keeps the browser tab title in sync with the current page, localized:
 * "<Page> · Tabibi Go Admin". Every route under the admin layout resolves its
 * title from the nav registry (longest path prefix wins); the login flow passes
 * its own key. WCAG 2.4.2 (titled pages) and basic SEO share the same string.
 */

import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'

import { NAV_ITEMS } from '@/components/layout/nav'

const SECTION_TITLES = NAV_ITEMS.map((item) => [item.to, `nav.${item.labelKey}`] as const).sort(
  (a, b) => b[0].length - a[0].length,
)

export function usePageTitle(overrideKey?: string) {
  const { pathname } = useLocation()
  const { t } = useTranslation()
  useEffect(() => {
    let key = overrideKey
    if (!key) {
      if (pathname === '/account') key = 'account.title'
      else key = SECTION_TITLES.find(([p]) => pathname === p || pathname.startsWith(`${p}/`))?.[1] ?? 'nav.dashboard'
    }
    document.title = `${t(key)} · ${t('app.name')}`
  }, [pathname, overrideKey, t])
}
