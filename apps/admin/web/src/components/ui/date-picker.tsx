/**
 * src/components/ui/date-picker.tsx
 * ------------------------------------------------------------------
 * Themed date picker (p32) replacing the native <input type="date">, whose
 * popup is browser-chrome and cannot be styled (plain white, English header,
 * no dark mode). Same contract as the native input: value is a 'YYYY-MM-DD'
 * string ('' = empty) and onChange receives the same format, so existing
 * filter logic keeps working unchanged.
 *
 * Built on Radix Popover (already a dependency) with a hand-rolled month
 * grid - no new packages. Month and weekday names come from Intl in the
 * active i18n language (Arabic month names in AR), the week starts Saturday
 * for Arabic and Monday for English, and RTL flips the navigation arrows.
 * The popup reuses the menu surface + soft open/close motion from the select
 * dropdown (tabibi-menu keyframes), and day states follow the app's color
 * contract: hover tints, 1px-less press shade, mint #55E6AE for the selected
 * day in both themes.
 */

"use client"

import * as React from "react"
import { Popover as PopoverPrimitive } from "radix-ui"
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"

interface DatePickerProps {
  id?: string
  /** 'YYYY-MM-DD' or '' (empty). Identical to the native date input value. */
  value: string
  onChange: (value: string) => void
  className?: string
  "aria-label"?: string
}

function parseYmd(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return date
}

function toYmd(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

function DatePicker({ id, value, onChange, className, "aria-label": ariaLabel }: DatePickerProps) {
  const { t, i18n } = useTranslation()
  const isArabic = i18n.language.startsWith("ar")
  const locale = isArabic ? "ar-EG" : "en-GB"
  const weekStartsOn = isArabic ? 6 : 1

  const selected = parseYmd(value)
  const selectedYmd = selected ? toYmd(selected) : null
  const todayYmd = toYmd(new Date())

  const [open, setOpen] = React.useState(false)
  const [viewDate, setViewDate] = React.useState<Date>(() => selected ?? new Date())
  // Re-anchor the visible month to the current value whenever the popup opens.
  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (nextOpen) setViewDate(selected ?? new Date())
  }

  const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(viewDate)
  const triggerLabel = selected
    ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(selected)
    : null

  const weekdayNames = React.useMemo(() => {
    // Any Sunday-anchored week works; format each weekday short in the locale.
    const base = new Date(2026, 10, 22) // a Sunday
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(base)
      day.setDate(base.getDate() + ((weekStartsOn + index) % 7))
      return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(day)
    })
  }, [locale, weekStartsOn])

  const cells = React.useMemo(() => {
    const first = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1)
    const offset = (first.getDay() - weekStartsOn + 7) % 7
    const start = new Date(first)
    start.setDate(first.getDate() - offset)
    return Array.from({ length: 42 }, (_, index) => {
      const day = new Date(start)
      day.setDate(start.getDate() + index)
      return day
    })
  }, [viewDate, weekStartsOn])

  const moveMonth = (delta: number) => {
    setViewDate((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1))
  }

  const pick = (day: Date) => {
    onChange(toYmd(day))
    setOpen(false)
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <PopoverPrimitive.Trigger asChild>
        <button
          id={id}
          type="button"
          aria-label={ariaLabel}
          className={cn(
            "flex h-10 w-44 items-center justify-between gap-2 rounded-md border border-input bg-background px-3 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            triggerLabel ? "text-foreground" : "text-muted-foreground",
            className
          )}
        >
          <span className="truncate">{triggerLabel ?? t("common.pickDate")}</span>
          <CalendarIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          className="z-50 w-64 origin-(--radix-popover-content-transform-origin) rounded-2xl bg-popover p-3 text-popover-foreground shadow-md ring-1 ring-foreground/10 motion-safe:data-[state=open]:animate-[tabibi-menu-in_300ms_cubic-bezier(0.22,1,0.36,1)] motion-safe:data-[state=closed]:animate-[tabibi-menu-out_200ms_cubic-bezier(0.22,1,0.36,1)]"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label={t("common.prevMonth")}
              onClick={() => moveMonth(-1)}
              className="flex size-7 items-center justify-center rounded-full transition-colors hover:bg-[#D7ECEF] active:bg-[#A8CDD2] dark:hover:bg-[#123F46] dark:active:bg-[#0A2A30]"
            >
              <ChevronLeftIcon className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            </button>
            <p className="text-sm font-semibold" aria-live="polite">
              {monthLabel}
            </p>
            <button
              type="button"
              aria-label={t("common.nextMonth")}
              onClick={() => moveMonth(1)}
              className="flex size-7 items-center justify-center rounded-full transition-colors hover:bg-[#D7ECEF] active:bg-[#A8CDD2] dark:hover:bg-[#123F46] dark:active:bg-[#0A2A30]"
            >
              <ChevronRightIcon className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-0.5" aria-label={monthLabel}>
            {weekdayNames.map((name, index) => (
              <span key={index} className="flex size-8 items-center justify-center text-xs text-muted-foreground">
                {name}
              </span>
            ))}
            {cells.map((day) => {
              const ymd = toYmd(day)
              const outside = day.getMonth() !== viewDate.getMonth()
              const isSelected = ymd === selectedYmd
              const isToday = ymd === todayYmd
              return (
                <button
                  key={ymd}
                  type="button"
                  aria-label={new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(day)}
                  aria-pressed={isSelected}
                  aria-current={isToday ? "date" : undefined}
                  onClick={() => pick(day)}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#55E6AE]",
                    outside && "opacity-40",
                    isSelected
                      ? "bg-[#55E6AE] font-semibold text-[#072027] hover:bg-[#55E6AE]"
                      : cn(
                          "hover:bg-[#D7ECEF] active:bg-[#A8CDD2] dark:hover:bg-[#123F46] dark:active:bg-[#0A2A30]",
                          isToday && "ring-1 ring-inset ring-[#2F8A78] dark:ring-[#55E6AE]"
                        )
                  )}
                >
                  {new Intl.NumberFormat(locale).format(day.getDate())}
                </button>
              )
            })}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-foreground/10 pt-2">
            <button
              type="button"
              onClick={() => {
                onChange("")
                setOpen(false)
              }}
              className="rounded-md px-2 py-1 text-sm font-medium text-muted-foreground transition-colors hover:bg-[#D7ECEF] hover:text-foreground dark:hover:bg-[#123F46]"
            >
              {t("common.clear")}
            </button>
            <button
              type="button"
              onClick={() => pick(new Date())}
              className="rounded-md px-2 py-1 text-sm font-medium text-[#2F8A78] transition-colors hover:bg-[#D7ECEF] dark:text-[#55E6AE] dark:hover:bg-[#123F46]"
            >
              {t("common.today")}
            </button>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

export { DatePicker, type DatePickerProps }
