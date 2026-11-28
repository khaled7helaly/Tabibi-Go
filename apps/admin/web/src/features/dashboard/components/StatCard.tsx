/**
 * src/features/dashboard/components/StatCard.tsx
 * ------------------------------------------------------------------
 * The stacked KPI card from the reference: small label, big tabular number,
 * a solid dark delta pill, a muted period caption and a tiny dotted-column
 * visual. The number counts up unless the user asked for reduced motion.
 */

import { memo } from 'react'
import type { LucideIcon } from 'lucide-react'

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useCountUp } from '@/hooks/useMotion'
import { cn } from '@/lib/utils'

import { DeltaPill } from './DeltaPill'

interface StatCardProps {
  label: string
  value: number
  /** Formats the animated number (defaults to a grouped integer). */
  format?: (value: number) => string
  /** Unit rendered next to the number, e.g. "EGP". */
  suffix?: string
  delta: number | null
  /** Muted caption under the number, e.g. "vs previous 30 days". */
  caption: string
  /** Raw daily values driving the dotted-column visual. */
  series: number[]
  icon?: LucideIcon
  isLoading?: boolean
  className?: string
}

/** How many dots the mini visual renders. */
const DOT_COUNT = 16

export const StatCard = memo(function StatCard({
  label,
  value,
  format,
  suffix,
  delta,
  caption,
  series,
  icon: Icon,
  isLoading = false,
  className,
}: StatCardProps) {
  const animated = useCountUp(value)
  const display = format ? format(animated) : Math.round(animated).toLocaleString('en-US')

  // Keep the most recent DOT_COUNT samples and normalise them for the mini bars.
  const samples = series.slice(-DOT_COUNT)
  const peak = samples.reduce((max, sample) => Math.max(max, sample), 0)

  if (isLoading) {
    return (
      <Card className={cn('rounded-2xl p-5', className)}>
        <Skeleton className="h-3 w-20" />
        <Skeleton className="mt-4 h-8 w-28" />
        <Skeleton className="mt-3 h-4 w-24" />
        <Skeleton className="mt-5 h-8 w-full" />
      </Card>
    )
  }

  return (
    <Card
      className={cn(
        'group rounded-2xl p-5 transition-[transform,box-shadow] duration-200 motion-reduce:transition-none hover:-translate-y-0.5 hover:shadow-md',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 flex items-baseline gap-1.5">
            <span className="text-[28px] font-semibold leading-none tracking-tight tabular-nums">
              {display}
            </span>
            {suffix && <span className="text-xs font-medium text-muted-foreground">{suffix}</span>}
          </p>
        </div>
        {Icon && (
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
            <Icon aria-hidden="true" className="h-4 w-4" />
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <DeltaPill delta={delta} context={caption} />
        <span className="truncate text-xs text-muted-foreground">{caption}</span>
      </div>

      {/* Tiny visual: dotted columns scaled to the period peak. */}
      <div
        aria-hidden="true"
        className="mt-5 flex h-8 items-end gap-1"
      >
        {samples.length === 0
          ? Array.from({ length: DOT_COUNT }).map((_, index) => (
              <span key={index} className="h-2 w-1.5 flex-1 rounded-full bg-border" />
            ))
          : samples.map((sample, index) => {
              const ratio = peak > 0 ? sample / peak : 0
              const height = Math.max(ratio * 100, 8)
              const isLast = index === samples.length - 1
              return (
                <span
                  key={index}
                  style={{ height: `${height}%` }}
                  className={cn(
                    'w-1.5 flex-1 rounded-full transition-colors',
                    isLast ? 'bg-primary' : 'bg-border group-hover:bg-accent',
                  )}
                />
              )
            })}
      </div>
    </Card>
  )
})
