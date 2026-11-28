/**
 * src/features/bookings/components/BookingsTable.tsx
 * ------------------------------------------------------------------
 * Bookings data table with filtering, sorting, and pagination.
 * Read-only monitoring - no admin actions on bookings.
 */

'use client'

import { useState, useCallback } from 'react'
import { Search, Filter, MoreHorizontal, Eye, Calendar, Clock, User, CreditCard, AlertCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/dropdown-menu'
import { Pagination } from '@/components/ui/pagination'
import { formatDate, formatPiastres } from '@/lib/format'
import {
  type BookingListItem,
  type BookingDetail,
  getBookingStatusLabel,
  getBookingStatusBadgeClass,
  getPaymentStatusLabel,
  getPaymentStatusBadgeClass,
  getBookingSourceLabel,
  getCancelledByLabel,
  type BookingsQueryParams,
  type BookingStatus,
  type BookingSource,
  type PaymentStatus,
} from '../types'

interface BookingsTableProps {
  bookings: BookingListItem[]
  currentPage: number
  total: number
  onPageChange: (page: number) => void
  onFilterChange: (filters: BookingsQueryParams) => void
  initialFilters: BookingsQueryParams
  isLoading: boolean
  onRowClick?: (booking: BookingListItem) => void
}

export function BookingsTable({
  bookings,
  currentPage,
  total,
  onPageChange,
  onFilterChange,
  initialFilters,
  isLoading,
  onRowClick,
}: BookingsTableProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'all'>(initialFilters.status || 'all')
  const [sourceFilter, setSourceFilter] = useState<BookingSource | 'all'>((initialFilters.source as BookingSource) || 'all')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<PaymentStatus | 'all'>((initialFilters.paymentStatus as PaymentStatus) || 'all')
  const [dateFrom, setDateFrom] = useState(initialFilters.from || '')
  const [dateTo, setDateTo] = useState(initialFilters.to || '')

  const handleFilterChange = useCallback(() => {
    onFilterChange({
      status: statusFilter !== 'all' ? statusFilter : undefined,
      source: sourceFilter !== 'all' ? sourceFilter : undefined,
      paymentStatus: paymentStatusFilter !== 'all' ? paymentStatusFilter : undefined,
      from: dateFrom || undefined,
      to: dateTo || undefined,
      page: 1,
    })
  }, [onFilterChange, statusFilter, sourceFilter, paymentStatusFilter, dateFrom, dateTo])

  const filteredBookings = searchQuery.trim()
    ? bookings.filter((b) => {
        const needle = searchQuery.trim().toLowerCase()
        return (
          b.id.toLowerCase().includes(needle) ||
          (b.patient?.fullName?.toLowerCase().includes(needle) ?? false) ||
          (b.provider?.fullName?.toLowerCase().includes(needle) ?? false) ||
          (b.catalog?.nameAr?.toLowerCase().includes(needle) ?? false) ||
          (b.catalog?.code?.toLowerCase().includes(needle) ?? false)
        )
      })
    : bookings

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const exactMatch = searchQuery.trim()
      ? bookings.find((b) => b.id.toLowerCase() === searchQuery.trim().toLowerCase())
      : undefined
    if (exactMatch && onRowClick) {
      onRowClick(exactMatch)
      return
    }
    handleFilterChange()
  }

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'pending_provider', label: 'Awaiting Provider' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'rated', label: 'Rated' },
    { value: 'provider_rejected', label: 'Rejected by Provider' },
    { value: 'cancelled', label: 'Cancelled' },
  ]

  const sourceOptions = [
    { value: 'all', label: 'All Sources' },
    { value: 'service', label: 'Service' },
    { value: 'request', label: 'Request' },
  ]

  const paymentStatusOptions = [
    { value: 'all', label: 'All Payment Statuses' },
    { value: 'unpaid', label: 'Unpaid' },
    { value: 'paid_cash', label: 'Paid (Cash)' },
  ]

  const sortOptions = [
    { value: 'created_desc', label: 'Newest First' },
    { value: 'scheduled_asc', label: 'Scheduled (Asc)' },
    { value: 'scheduled_desc', label: 'Scheduled (Desc)' },
  ]

  const totalPages = Math.ceil(total / (initialFilters.limit || 20))

  const handleSortChange = useCallback((sort: string) => {
    onFilterChange({ sort: sort as BookingsQueryParams['sort'], page: 1 })
  }, [onFilterChange])

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xl">Bookings Monitor</CardTitle>
        <div className="flex items-center gap-2">
          <Select value={initialFilters.sort || 'created_desc'} onValueChange={handleSortChange}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-4 mb-4 p-4 bg-muted/30 rounded-lg">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search booking ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                onKeyDown={(e) => e.key === 'Enter' && handleFilterChange()}
              />
            </div>
            <Select value={statusFilter} onValueChange={(value: string) => setStatusFilter(value as BookingStatus | 'all')}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sourceFilter} onValueChange={(value: string) => setSourceFilter(value as BookingSource | 'all')}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                {sourceOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={paymentStatusFilter} onValueChange={(value: string) => setPaymentStatusFilter(value as PaymentStatus | 'all')}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Payment" />
              </SelectTrigger>
              <SelectContent>
                {paymentStatusOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="dateFrom" className="text-sm font-medium whitespace-nowrap">From:</Label>
              <Input
                id="dateFrom"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-[160px]"
                max={dateTo || undefined}
              />
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="dateTo" className="text-sm font-medium whitespace-nowrap">To:</Label>
              <Input
                id="dateTo"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-[160px]"
                min={dateFrom || undefined}
              />
            </div>
            <Button type="submit"><Filter className="mr-2 h-4 w-4" /> Apply Filters</Button>
            <Button type="button" variant="outline" onClick={() => {
              setSearchQuery('')
              setStatusFilter('all')
              setSourceFilter('all')
              setPaymentStatusFilter('all')
              setDateFrom('')
              setDateTo('')
              onFilterChange({ page: 1 })
            }}>
              Clear
            </Button>
          </div>
        </form>

        {/* Table */}
        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">Booking ID</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead>Service</TableHead>
                <TableHead className="w-[160px]">Scheduled</TableHead>
                <TableHead className="w-[100px]">Duration</TableHead>
                <TableHead className="w-[120px]">Price</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead className="text-right w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-8">Loading...</TableCell>
                </TableRow>
              ) : filteredBookings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">No bookings found</TableCell>
                </TableRow>
              ) : (
                filteredBookings.map(booking => (
                  <TableRow
                    key={booking.id}
                    onClick={() => onRowClick?.(booking)}
                    className="cursor-pointer hover:bg-muted/50"
                  >
                    <TableCell className="font-mono text-sm">
                      {booking.id.slice(0, 8)}...
                    </TableCell>
                    <TableCell>
                      <Badge className={getBookingStatusBadgeClass(booking.status)}>
                        {getBookingStatusLabel(booking.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{getBookingSourceLabel(booking.source)}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span>{booking.patient?.fullName || '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span>{booking.provider?.fullName || '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell>{booking.catalog?.nameAr || booking.catalog?.code || '—'}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        {formatDate(booking.scheduledAt, { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                        {booking.durationMinutes} min
                      </div>
                    </TableCell>
                    <TableCell className="font-mono tabular-nums">{booking.price.toLocaleString()} EGP</TableCell>
                    <TableCell>
                      <Badge className={getPaymentStatusBadgeClass(booking.paymentStatus)}>
                        {getPaymentStatusLabel(booking.paymentStatus)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0" aria-label="More actions">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Booking Details</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => onRowClick?.(booking)}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>
                          {booking.commissionEntry && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-primary">
                                <CreditCard className="mr-2 h-4 w-4" />
                                Commission: {formatPiastres(booking.commissionEntry.amount)}
                              </DropdownMenuItem>
                            </>
                          )}
                          {(booking as BookingDetail).cancelReason && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive">
                                <AlertCircle className="mr-2 h-4 w-4" />
                                Cancelled by {getCancelledByLabel((booking as BookingDetail).cancelledBy)}: {(booking as BookingDetail).cancelReason}
                              </DropdownMenuItem>
                            </>
                          )}
                          {(booking as BookingDetail).rejectionReason && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive">
                                <AlertCircle className="mr-2 h-4 w-4" />
                                Rejected: {(booking as BookingDetail).rejectionReason}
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
          <div className="flex items-center justify-between mt-4">
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages} — {total} bookings
            </span>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
              showFirstLast={false}
              showPrevNext={true}
              ariaLabel="Bookings pagination"
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}