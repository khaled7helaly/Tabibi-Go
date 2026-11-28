/**
 * src/features/finance/components/LedgerTable.tsx
 * ------------------------------------------------------------------
 * Ledger table aligned with GET /balance/ledger response contract:
 * supports `welcome_credit | top_up | commission | adjustment`, reference,
 * reason, actor (`createdBy`), and Cairo date range filtering.
 */

import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime, formatEnumLabel, formatPiastres } from '@/lib/format'
import type { LedgerEntry, LedgerType } from '../types'

interface LedgerTableProps {
  entries: LedgerEntry[]
  total: number
  page: number
  limit: number
  typeFilter: LedgerType | 'all'
  fromDate: string
  toDate: string
  providerId?: string
  isLoading: boolean
  onTypeFilterChange: (type: LedgerType | 'all') => void
  onFromDateChange: (from: string) => void
  onToDateChange: (to: string) => void
  onClearFilters: () => void
  onPageChange: (page: number) => void
  onSelectProvider?: (providerId: string) => void
}

function typeBadgeVariant(type: LedgerType) {
  switch (type) {
    case 'top_up':
    case 'welcome_credit':
      return 'success' as const
    case 'commission':
      return 'secondary' as const
    case 'adjustment':
      return 'warning' as const
  }
}

export function LedgerTable({
  entries,
  total,
  page,
  limit,
  typeFilter,
  fromDate,
  toDate,
  providerId,
  isLoading,
  onTypeFilterChange,
  onFromDateChange,
  onToDateChange,
  onClearFilters,
  onPageChange,
  onSelectProvider,
}: LedgerTableProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const hasFilters = typeFilter !== 'all' || Boolean(fromDate) || Boolean(toDate) || Boolean(providerId)

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-end gap-3 rounded-lg border p-3 bg-card">
        <div className="space-y-1 min-w-[180px]">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="ledger-type-filter">
            Entry Type
          </label>
          <Select
            value={typeFilter}
            onValueChange={(value) => onTypeFilterChange(value as LedgerType | 'all')}
          >
            <SelectTrigger id="ledger-type-filter">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="welcome_credit">Welcome Credit</SelectItem>
              <SelectItem value="top_up">Top-up</SelectItem>
              <SelectItem value="commission">Commission</SelectItem>
              <SelectItem value="adjustment">Adjustment</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="ledger-from-date">
            From (Cairo date)
          </label>
          <Input
            id="ledger-from-date"
            type="date"
            value={fromDate}
            onChange={(e) => onFromDateChange(e.target.value)}
            className="w-40"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="ledger-to-date">
            To (Cairo date)
          </label>
          <Input
            id="ledger-to-date"
            type="date"
            value={toDate}
            onChange={(e) => onToDateChange(e.target.value)}
            className="w-40"
          />
        </div>

        {providerId && (
          <div className="text-xs bg-muted px-2.5 py-1.5 rounded-md font-mono">
            Provider: {providerId}
          </div>
        )}

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={onClearFilters}>
            <X className="me-1 h-4 w-4" />
            Clear Filters
          </Button>
        )}
      </div>

      {/* Data Table */}
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date &amp; Time</TableHead>
              <TableHead>Provider</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-end">Amount</TableHead>
              <TableHead className="text-end">Balance After</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Reason / Actor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  Loading ledger entries...
                </TableCell>
              </TableRow>
            ) : entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No ledger entries match the current filters.
                </TableCell>
              </TableRow>
            ) : (
              entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatDateTime(entry.createdAt)}
                  </TableCell>
                  <TableCell>
                    {onSelectProvider ? (
                      <button
                        type="button"
                        onClick={() => onSelectProvider(entry.provider.id)}
                        className="font-medium hover:underline text-start"
                      >
                        {entry.provider.fullName ?? 'Unnamed Provider'}
                      </button>
                    ) : (
                      <span className="font-medium">
                        {entry.provider.fullName ?? 'Unnamed Provider'}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={typeBadgeVariant(entry.type)}>
                      {formatEnumLabel(entry.type)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-end font-mono font-semibold whitespace-nowrap">
                    <span
                      className={
                        entry.amount >= 0
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }
                    >
                      {entry.amount >= 0 ? '+' : ''}
                      {formatPiastres(entry.amount)}
                    </span>
                  </TableCell>
                  <TableCell className="text-end font-mono whitespace-nowrap">
                    {formatPiastres(entry.balanceAfter)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {entry.reference ?? '—'}
                  </TableCell>
                  <TableCell className="max-w-[260px] text-xs">
                    <div className="truncate" title={entry.reason ?? undefined}>
                      {entry.reason ??
                        (entry.meta?.bookingPrice !== undefined && entry.meta?.rate !== undefined
                          ? `Booking ${entry.meta.bookingPrice} EGP @ ${(entry.meta.rate * 100).toFixed(1)}%`
                          : '—')}
                    </div>
                    {entry.createdBy && (
                      <div className="text-muted-foreground truncate">
                        by {entry.createdBy.name} ({entry.createdBy.role})
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
        <div className="text-muted-foreground">
          Showing page {page} of {totalPages} ({total} total entries)
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1 || isLoading}
          >
            <ChevronLeft className="h-4 w-4 me-1" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages || isLoading}
          >
            Next
            <ChevronRight className="h-4 w-4 ms-1" />
          </Button>
        </div>
      </div>
    </div>
  )
}
