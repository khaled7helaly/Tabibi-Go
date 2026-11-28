import * as React from "react"
import { cn } from "cn"

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div
      data-slot="table-container"
      className="relative w-full overflow-x-auto px-2 py-1 sm:px-3"
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        // p28: the highlight paints the CELLS, not the row. A tr background is a
        // square-cornered strip that runs edge to edge of a flush card and
        // overshoots the row (and the card's 32px rounding); cell backgrounds
        // make the existing rounded first/last-cell classes real, so the bar
        // fits the row exactly on both ends, in LTR and RTL.
        "border-b [&>td]:transition-colors [&>th]:transition-colors hover:[&>td]:bg-[#BFE0E4] hover:[&>th]:bg-[#BFE0E4] has-aria-expanded:[&>td]:bg-[#A8CDD2] has-aria-expanded:[&>th]:bg-[#A8CDD2] data-[state=selected]:[&>td]:bg-[#A8CDD2] data-[state=selected]:[&>th]:bg-[#A8CDD2] dark:hover:[&>td]:bg-[#123F46] dark:hover:[&>th]:bg-[#123F46] dark:has-aria-expanded:[&>td]:bg-[#0E3037] dark:has-aria-expanded:[&>th]:bg-[#0E3037] dark:data-[state=selected]:[&>td]:bg-[#0E3037] dark:data-[state=selected]:[&>th]:bg-[#0E3037] [&>td:first-child]:rounded-s-lg [&>td:last-child]:rounded-e-lg [&>th:first-child]:rounded-s-lg [&>th:last-child]:rounded-e-lg",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-2 text-start align-middle text-[12px] font-bold uppercase tracking-[1.2px] whitespace-nowrap text-[#33555C] dark:text-[#A8CDD2] [&:has([role=checkbox])]:pe-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pe-0",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
