/**
 * src/components/providers.tsx
 * ------------------------------------------------------------------
 * Application providers wrapper.
 * Includes: AuthProvider, ThemeProvider, LocationProvider, etc.
 */

import type { ReactNode } from 'react'
import { BrowserRouter } from 'react-router'
import { Provider } from 'react-redux'
import { Toaster } from 'sonner'

import { AuthProvider } from '@/contexts/AuthContext'
import { store } from '@/store'

interface ProvidersProps {
  children: ReactNode
}

export function Providers({ children }: ProvidersProps) {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <AuthProvider>
          {children}
          <Toaster
            position="top-right"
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
