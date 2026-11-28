/**
 * src/components/reports/MiniBars.tsx
 * ------------------------------------------------------------------
 * A tiny dependency-free bar chart for the report series: one column per
 * period, height proportional to the value, the value and period as text
 * under/inside. Zero-height periods still render a hairline so gaps show.
 */

import { formatNumber } from '@/lib/format'

export function MiniBars({
  points,
  formatValue = (value: number) => formatNumber(value),
}: {
  points: Array<{ period: string; value: number }>
  formatValue?: (value: number) => string
}) {
  const max = Math.max(1, ...points.map((p) => Math.abs(p.value)))
  return (
    <div className="overflow-x-auto">
      <div className="flex h-40 min-w-max items-end gap-1 px-1" role="img">
        {points.map((point) => (
          <div key={point.period} className="flex w-10 flex-col items-center justify-end gap-1 self-stretch">
            <div
              className="w-6 rounded-t bg-primary/70"
              style={{ height: `${Math.max(2, (Math.abs(point.value) / max) * 100)}%` }}
              title={`${point.period}: ${formatValue(point.value)}`}
            />
            <span className="text-[10px] text-muted-foreground" dir="ltr">
              {point.period.slice(5)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
