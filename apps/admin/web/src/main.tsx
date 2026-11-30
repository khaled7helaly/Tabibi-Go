import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Providers } from '@/components/providers'
import { applyTheme, resolveInitialTheme } from '@/lib/theme'

// Apply the persisted / system theme before the first paint so there is no flash.
applyTheme(resolveInitialTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <App />
    </Providers>
  </StrictMode>,
)
