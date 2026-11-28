/**
 * src/lib/viewTransition.ts
 * ------------------------------------------------------------------
 * Runs a UI update inside the browser View Transitions API so the old and new
 * screens cross-fade as one picture (the warm, soft switch from the previous
 * admin design). Falls back to a temporary CSS class (slower color fade) when
 * the API is missing, and to an instant update under reduced motion.
 *
 * waitForRoute: the update is a navigation, so the transition snapshot waits
 * until the new page has rendered (the app shell calls notifyRouteRendered).
 */

import { flushSync } from 'react-dom'

type ViewTransitionDocument = {
  startViewTransition?: (update: () => void | Promise<void>) => { finished: Promise<unknown> }
}

let routeRendered: (() => void) | null = null
let navMountPending = false

/** Called by the app shell after each route change has rendered. */
export function notifyRouteRendered(): void {
  routeRendered?.()
  routeRendered = null
}

/**
 * True once per navigation that ran inside a view transition; the app shell
 * consumes it to skip the new page's own entry animation for that mount
 * (the transition already animated it in).
 */
export function consumeNavMount(): boolean {
  const pending = navMountPending
  navMountPending = false
  return pending
}

export function withViewTransition(
  update: () => void,
  htmlClass: string,
  fallbackClass?: string,
  waitForRoute = false,
): void {
  const root = document.documentElement
  const doc = document as unknown as ViewTransitionDocument
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (waitForRoute) navMountPending = true

  if (!doc.startViewTransition || reduce) {
    if (fallbackClass && !reduce) {
      root.classList.add(fallbackClass)
      window.setTimeout(() => root.classList.remove(fallbackClass), 500)
    }
    update()
    return
  }

  root.classList.add(htmlClass)
  const transition = doc.startViewTransition.call(document, () => {
    if (waitForRoute) {
      return new Promise<void>((resolve) => {
        routeRendered = resolve
        update()
        window.setTimeout(resolve, 450)
      })
    }
    flushSync(update)
  })
  const cleanup = () => root.classList.remove(htmlClass)
  transition.finished.then(cleanup, cleanup)
}
