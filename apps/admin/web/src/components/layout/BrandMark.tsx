/**
 * src/components/layout/BrandMark.tsx
 * ------------------------------------------------------------------
 * The Tabibi Go brand lockup used by the console navbar and sidebar.
 *
 * The mark is drawn from the palette tokens (no image asset, no literal colour)
 * so it stays correct in both themes.
 */

import { Stethoscope } from 'lucide-react'
import { Link } from 'react-router'

import { ROUTES } from '@/routes/paths'
import { cn } from '@/lib/utils'

interface BrandMarkProps {
  className?: string
}

/** Square logo tile. */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm',
        className,
      )}
    >
      <Stethoscope className="h-4 w-4" />
    </span>
  )
}

interface BrandLockupProps {
  /** Hide the wordmark (icon-only rail / collapsed sidebar). */
  compact?: boolean
  /** Light text, for the transparent navbar that sits on the dark hero. */
  onHero?: boolean
  className?: string
  onClick?: () => void
}

/** Logo mark + product name + console tag; links back to Home. */
export function BrandLockup({ compact = false, onHero = false, className, onClick }: BrandLockupProps) {
  return (
    <Link
      to={ROUTES.root}
      onClick={onClick}
      className={cn(
        'flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        className,
      )}
      aria-label="Tabibi Go Console — go to Home"
    >
      <BrandMark />
      {!compact && (
        <span className="flex min-w-0 items-baseline gap-2">
          <span className={cn('text-sm font-semibold tracking-tight', onHero && 'text-[var(--hero-fg)]')}>
            Tabibi Go
          </span>
          <span
            className={cn(
              'rounded-full border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide',
              onHero
                ? 'border-[var(--glass-border)] text-[var(--hero-muted)]'
                : 'border-border text-muted-foreground',
            )}
          >
            Console
          </span>
        </span>
      )}
    </Link>
  )
}
