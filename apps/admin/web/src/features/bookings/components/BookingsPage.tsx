/**
 * src/features/bookings/components/BookingsPage.tsx
 * ------------------------------------------------------------------
 * Bookings Monitor page - read-only view of all bookings.
 * Uses BookingsTable and BookingDetailDialog for detail view.
 */

'use client'

import { useState } from 'react'
import { BookingsTable } from './BookingsTable'
import { BookingDetailDialog } from './BookingDetail'
import { useBookingsList, useBookingDetail } from '../hooks/useBookings'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function BookingsPage() {
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null)

  const {
    bookings,
    total,
    currentPage,
    isLoading,
    filters,
    setFilters,
    setPage,
  } = useBookingsList({})

  const { booking: selectedBooking } = useBookingDetail(selectedBookingId)

  const handleRowClick = (booking: { id: string }) => {
    setSelectedBookingId(booking.id)
  }

  const handleCloseDetail = () => {
    setSelectedBookingId(null)
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl font-bold tracking-tight">Bookings Monitor</CardTitle>
          <CardDescription>Read-only view of all bookings across the platform. No admin actions available.</CardDescription>
        </CardHeader>
      </Card>

      <BookingsTable
        bookings={bookings}
        currentPage={currentPage}
        total={total}
        onPageChange={setPage}
        onFilterChange={setFilters}
        initialFilters={filters}
        isLoading={isLoading}
        onRowClick={handleRowClick}
      />

      <BookingDetailDialog
        booking={selectedBooking}
        onClose={handleCloseDetail}
      />
    </div>
  )
}