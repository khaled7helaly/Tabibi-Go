/**
 * src/components/providers.tsx
 * ------------------------------------------------------------------
 * Application providers wrapper.
 * Includes: AuthProvider, ThemeProvider, LocationProvider, etc.
 */

import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BrowserRouter } from 'react-router'
import { Provider } from 'react-redux'
import { Toaster } from 'sonner'

import { AuthProvider } from '@/contexts/AuthContext'
import { store } from '@/store'

interface ProvidersProps {
  children: ReactNode
}

export function Providers({ children }: ProvidersProps) {
  // p29: toasts mirror the interface direction. In Arabic the rail sits on the
  // right, so a top-right toast lands on top of it (and away from the content
  // it confirms); mirrored placement keeps the toast over the content area in
  // both languages. dir pins the toast's internal layout (icon/text/close
  // order) to the same direction even if the document dir lags a render.
  const { i18n } = useTranslation()
  const rtl = i18n.dir() === 'rtl'

  return (
    <Provider store={store}>
      <BrowserRouter>
        <AuthProvider>
          {children}
          <Toaster
            position={rtl ? 'top-left' : 'top-right'}
            dir={rtl ? 'rtl' : 'ltr'}
            richColors
            closeButton
            toastOptions={{
              duration: 4000,
            }}
          />
        </AuthProvider>
      </BrowserRouter>
    </Provider>
  )
}
