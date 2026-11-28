/**
 * src/components/layout/ThemeToggle.tsx
 * ------------------------------------------------------------------
 * Dark/light switch with the medical heart mark from the previous Tabibi Go
 * admin design: a heart whose ECG pulse line "beats". Light mode = outlined
 * deep-teal heart with a teal pulse; dark mode = the heart fills with mint and
 * the pulse turns dark. The SVG stays mounted and only its colors morph, so the
 * icon swap itself animates smoothly. The whole-screen change runs through the
 * View Transitions API (soft 550ms cross-fade, see lib/viewTransition.ts).
 *
 * The choice is persisted in localStorage and applied to the root element's
 * `dark` class; index.html applies the saved value before first paint so there
 * is no flash of the wrong theme.
 */

import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { withViewTransition } from '@/lib/viewTransition'

const THEME_KEY = 'tabibi-admin-theme'

export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useTranslation()
  const [dark, setDark] = useState(() => localStorage.getItem(THEME_KEY) === 'dark')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
  }, [dark])

  return (
    <Button
      variant="outline"
      size="sm"
      className={className}
      onClick={() => withViewTransition(() => setDark((d) => !d), 'vt-theme', 'theme-fade')}
      aria-label={dark ? t('theme.toLight') : t('theme.toDark')}
    >
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="transition-transform duration-300 hover:scale-110"
      >
        {/* Heart: outline in light mode, softly filled with mint in dark mode */}
        <path
          d="M19.8 5.1a4.6 4.6 0 0 0-6.5 0L12 6.4l-1.3-1.3a4.6 4.6 0 1 0-6.5 6.5l1.3 1.3L12 19.4l6.5-6.5 1.3-1.3a4.6 4.6 0 0 0 0-6.5z"
          fill="currentColor"
          className={dark ? 'text-[#55E6AE] opacity-90 transition-all duration-300' : 'text-[#123F46] opacity-0 transition-all duration-300'}
          stroke="currentColor"
          strokeWidth="1.8"
        />
        {/* ECG pulse line inside the heart */}
        <path
          d="M4.5 12.5h3l1.8-3 2.9 6 1.8-3h3.5"
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={dark ? 'stroke-[#072027] transition-all duration-300' : 'stroke-[#087C68] transition-all duration-300'}
        />
      </svg>
    </Button>
  )
}
