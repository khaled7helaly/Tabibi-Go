/**
 * src/features/finance/components/ProviderBalanceTable.tsx
 * ------------------------------------------------------------------
 * Table component for displaying provider balances with filtering, sorting, and pagination.
 */

import * as React from 'react'
import { Search, ChevronUp, ChevronDown, Filter, ArrowUpDown, MoreHorizontal } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { formatPiastres } from '@/lib/format'
import type { ProviderBalanceItem, ProvidersQueryParams } from '../types'

interface ProviderBalanceTableProps {
  providers: ProviderBalanceItem[]
  total: number
  page: number
  limit: number
  state: ProvidersQueryParams['state']
  searchQuery: string
  isLoading: boolean
  canAdjust: boolean
  canRecordDirect: boolean
  onStateChange: (state: ProvidersQueryParams['state']) => void
  onSearchChange: (query: string) => void
  onPageChange: (page: number) => void
  onAdjust: (providerId: string, providerName: string, currentBalance: number) => void
  onViewDetails: (providerId: string) => void
  onRecordDirectTopup: (providerId: string, providerName: string) => void
}

export function ProviderBalanceTable({
  providers,
  total,
  page,
  limit,
  state,
  searchQuery,
  isLoading,
  canAdjust,
  canRecordDirect,
  onStateChange,
  onSearchChange,
  onPageChange,
  onAdjust,
  onViewDetails,
  onRecordDirectTopup,
}: ProviderBalanceTableProps) {
  const [sortKey, setSortKey] = React.useState<'balance' | 'name'>('balance')
  const [sortDirection, setSortDirection] = React.useState<'asc' | 'desc'>('asc')

  const handleSort = (key: 'balance' | 'name') => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection('asc')
    }
  }

  const sortedProviders = React.useMemo(() => {
    return [...providers].sort((a, b) => {
      let aVal: string | number
      let bVal: string | number

      if (sortKey === 'balance') {
        aVal = a.balance
        bVal = b.balance
      } else {
        aVal = a.provider.fullName || ''
        bVal = b.provider.fullName || ''
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
      return 0
    })
  }, [providers, sortKey, sortDirection])

  const totalPages = Math.ceil(total / limit)

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="h-8 w-48 animate-pulse bg-muted rounded" />
          <div className="h-8 w-48 animate-pulse bg-muted rounded" />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Provider</TableHead>
              <TableHead>Profession</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Pending Top-ups</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell><div className="h-4 w-32 animate-pulse bg-muted rounded" /></TableCell>
                <TableCell><div className="h-4 w-24 animate-pulse bg-muted rounded" /></TableCell>
                <TableCell className="text-right"><div className="h-4 w-24 animate-pulse bg-muted rounded" /></TableCell>
                <TableCell><div className="h-4 w-20 animate-pulse bg-muted rounded" /></TableCell>
                <TableCell><div className="h-4 w-16 animate-pulse bg-muted rounded" /></TableCell>
                <TableCell className="text-right"><div className="h-4 w-16 animate-pulse bg-muted rounded" /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  const getBalanceStatus = (balance: number) => {
    if (balance > 0) return { label: 'Positive', variant: 'success' as const }
    if (balance === 0) return { label: 'Zero', variant: 'warning' as const }
    return { label: 'Negative', variant: 'destructive' as const }
  }

  const getApprovalStatus = (isApproved: boolean) => {
    return isApproved
      ? { label: 'Approved', variant: 'success' as const }
      : { label: 'Pending', variant: 'warning' as const }
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search providers..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10"
              aria-label="Search providers"
            />
          </div>
          <Select value={state || 'all'} onValueChange={(value: string) => onStateChange(value as ProvidersQueryParams['state'])}>
            <SelectTrigger className="w-[180px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="positive">Positive Balance</SelectItem>
              <SelectItem value="zero_or_negative">Zero or Negative</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total}</span>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="cursor-pointer" onClick={() => handleSort('name')}>
                <div className="flex items-center gap-1">
                  Provider
                  {sortKey === 'name' && (
                    sortDirection === 'asc' ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </div>
              </TableHead>
              <TableHead>Profession</TableHead>
              <TableHead className="cursor-pointer text-right" onClick={() => handleSort('balance')}>
                <div className="flex items-center justify-end gap-1">
                  Balance
                  {sortKey === 'balance' && (
                    sortDirection === 'asc' ? <ArrowUpDown className="h-3.5 w-3.5" /> : <ArrowUpDown className="h-3.5 w-3.5" />
                  )}
                </div>
              </TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Pending Top-ups</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedProviders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No providers found
                </TableCell>
              </TableRow>
            ) : (
              sortedProviders.map((provider) => (
                <TableRow key={provider.provider.id}>
                  <TableCell className="font-medium">
                    <div>
                      <div className="font-medium">{provider.provider.fullName || '—'}</div>
                      <div className="text-xs text-muted-foreground">ID: {provider.provider.id.slice(-8)}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {provider.provider.profession ? (
                      <span className="text-sm">{provider.provider.profession.nameAr} ({provider.provider.profession.code})</span>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium">
                    {formatPiastres(provider.balance)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge variant={getBalanceStatus(provider.balance).variant}>
                        {getBalanceStatus(provider.balance).label}
                      </Badge>
                      <Badge variant={getApprovalStatus(provider.provider.isApproved).variant}>
                        {getApprovalStatus(provider.provider.isApproved).label}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    {provider.pendingTopups && provider.pendingTopups > 0 ? (
                      <Badge variant="warning">{provider.pendingTopups} pending</Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0" aria-label="More actions">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem
                          onClick={() => onViewDetails(provider.provider.id)}
                          className="flex items-center gap-2"
                        >
                          View Details
                        </DropdownMenuItem>
                        {canRecordDirect && (
                          <DropdownMenuItem
                            onClick={() => onRecordDirectTopup(provider.provider.id, provider.provider.fullName || 'Provider')}
                            className="flex items-center gap-2"
                          >
                            Record Direct Top-up
                          </DropdownMenuItem>
                        )}
                        {canAdjust && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onAdjust(provider.provider.id, provider.provider.fullName || 'Provider', provider.balance)}
                              className="flex items-center gap-2"
                            >
                              Adjust Balance
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(page + 1)}
              disabled={page === totalPages}
            >
              Next
            </Button>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </div>
        </div>
      )}
    </div>
  )
}