/**
 * src/components/layout/SkipToContent.tsx
 * ------------------------------------------------------------------
 * The keyboard skip link, shared by both shells (Home and dashboard). It must be
 * the first focusable element on the page and target the `#main-content`
 * landmark, which every shell renders with `tabIndex={-1}`.
 */

const SKIP_LINK_CLASS = [
  'sr-only focus-visible:not-sr-only focus-visible:fixed',
  'focus-visible:start-4 focus-visible:top-4 focus-visible:z-[60]',
  'focus-visible:rounded-md focus-visible:bg-primary focus-visible:px-4 focus-visible:py-2',
  'focus-visible:text-sm focus-visible:font-medium focus-visible:text-primary-foreground',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
].join(' ')

export function SkipToContent() {
  return (
    <a href="#main-content" className={SKIP_LINK_CLASS}>
      Skip to main content
    </a>
  )
}
