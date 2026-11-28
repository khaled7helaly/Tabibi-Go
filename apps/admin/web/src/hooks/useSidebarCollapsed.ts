/**
 * src/hooks/useSidebarCollapsed.ts
 * ------------------------------------------------------------------
 * Expanded (~264px) ⇄ collapsed icon rail (~72px) state for the dashboard
 * sidebar. Persisted in localStorage and toggled with Ctrl/Cmd+B.
 */

import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'tabibi-go-console-sidebar'

export const SIDEBAR_WIDTH_EXPANDED = 264
export const SIDEBAR_WIDTH_COLLAPSED = 72

function readStored(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'collapsed'
  } catch {
    return false
  }
}

export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(readStored)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, collapsed ? 'collapsed' : 'expanded')
    } catch {
      // Storage can be unavailable (private mode / blocked cookies).
    }
  }, [collapsed])

  const toggle = useCallback(() => setCollapsed((current) => !current), [])

  // Ctrl/Cmd+B mirrors the sidebar toggle button.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'b') return
      event.preventDefault()
      toggle()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggle])

  return { collapsed, toggle, setCollapsed }
}
