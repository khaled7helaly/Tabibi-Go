/**
 * src/components/layout/LanguageToggle.tsx
 * ------------------------------------------------------------------
 * English/Arabic switch, styled exactly like the Stitch design's language
 * switcher: a deep-teal segmented pill, the active language on mint with dark
 * text, the inactive one white turning mint on hover. Flipping the language
 * also flips the document direction (see i18n/index.ts).
 */

import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'
import { withViewTransition } from '@/lib/viewTransition'

export function LanguageToggle() {
  const { i18n, t } = useTranslation()
  const isArabic = i18n.language === 'ar'

  const option = (active: boolean) =>
    cn(
      'rounded-full px-4 py-1 text-[12px] font-bold tracking-[1.2px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#55E6AE]',
      active ? 'bg-[#55E6AE] text-[#072027]' : 'text-white hover:text-[#55E6AE]',
    )

  return (
    <div
      role="group"
      aria-label={t('language.switcher')}
      className="inline-flex items-center rounded-full border border-[#1F4E56]/40 bg-[#123F46] p-1"
    >
      <button
        type="button"
        className={option(!isArabic)}
        aria-pressed={!isArabic}
        aria-label={`EN · ${t('language.switchToEnglish')}`}
        onClick={() => withViewTransition(() => void i18n.changeLanguage('en'), 'vt-lang', 'lang-fade')}
      >
        EN
      </button>
      <button
        type="button"
        className={option(isArabic)}
        aria-pressed={isArabic}
        aria-label={`AR · ${t('language.switchToArabic')}`}
        onClick={() => withViewTransition(() => void i18n.changeLanguage('ar'), 'vt-lang', 'lang-fade')}
      >
        AR
      </button>
    </div>
  )
}
