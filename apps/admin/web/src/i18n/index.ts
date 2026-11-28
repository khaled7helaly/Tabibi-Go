/**
 * src/i18n/index.ts
 * ------------------------------------------------------------------
 * Bilingual (English/Arabic) setup for the admin console.
 *
 * - The choice persists in localStorage ('tabibi-admin-lang') and defaults to English.
 * - Switching language also flips the document: lang attribute and dir (ltr/rtl),
 *   which activates the Cairo Arabic font stack and the rtl: Tailwind variant that
 *   already exist in the shell (styles/fonts.css, index.css).
 * - Imported once from main.tsx before the app renders.
 */

import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import { en } from '@/i18n/en'
import { ar } from '@/i18n/ar'

export const LANGUAGE_STORAGE_KEY = 'tabibi-admin-lang'
export type AdminLanguage = 'en' | 'ar'

function storedLanguage(): AdminLanguage {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY) === 'ar' ? 'ar' : 'en'
  } catch {
    return 'en'
  }
}

export function applyDocumentDirection(language: AdminLanguage) {
  document.documentElement.lang = language
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ar: { translation: ar },
  },
  lng: storedLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', (language) => {
  const next: AdminLanguage = language === 'ar' ? 'ar' : 'en'
  applyDocumentDirection(next)
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, next)
  } catch {
    // Private mode: the switch still works for this session.
  }
})

applyDocumentDirection(storedLanguage())

export default i18n
