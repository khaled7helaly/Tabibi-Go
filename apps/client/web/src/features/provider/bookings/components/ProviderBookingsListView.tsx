"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CalendarCheck, Clock, MapPin, MessageSquare, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Tabs } from "@/components/ui/Tabs";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Pagination } from "@/components/shared/Pagination";
import { PageHeader } from "@/components/shared/PageHeader";
import { usePagination } from "@/hooks/usePagination";
import { formatCurrency, formatDateTime } from "@/lib/utils/format";
import type { PatientProfile, ServiceItem } from "@/types";
import { useProviderBookings } from "../hooks/useProviderBookings";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "pending_provider", label: "Pending Response" },
  { value: "confirmed", label: "Confirmed" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" }
];

const CHAT_ELIGIBLE = new Set(["confirmed", "upcoming", "in_progress", "completed"]);

export function ProviderBookingsListView() {
  const [statusFilter, setStatusFilter] = useState("");
  const { page, setPage, resetPage } = usePagination(1);
  const { bookings, pagination, isLoading, error } = useProviderBookings(
    statusFilter,
    page
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Provider Bookings"
        description="Manage incoming direct bookings and confirmed home-visit appointments."
      />

      <Tabs
        options={STATUS_TABS}
        value={statusFilter}
        onChange={(next) => {
          setStatusFilter(next);
          resetPage();
        }}
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="h-6 w-6" />}
          title="No bookings found"
          description="Apply to open patient requests or publish your catalog services to receive bookings."
          action={
            <Link href="/provider/applications">
              <Button>Browse Open Requests</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const patient =
              typeof booking.patientId === "object" && booking.patientId !== null
                ? (booking.patientId as Partial<PatientProfile>)
                : null;
            const service =
              typeof booking.serviceId === "object" && booking.serviceId !== null
                ? (booking.serviceId as Partial<ServiceItem>)
                : null;

            return (
              <Card key={booking._id} className="transition-shadow hover:shadow-sm">
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={booking.status} />
                      <h2 className="text-base font-semibold text-slate-900">
                        {service?.title || "Home Care Visit"}
                      </h2>
                      <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-800">
                        {formatCurrency(
                          booking.priceSnapshot,
                          booking.currencySnapshot
                        )}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-slate-700">
                      Patient: {patient?.fullName || "Patient"}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-teal-600" />
                        {formatDateTime(booking.scheduledAt)} ({booking.durationMinutes} mins)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-teal-600" />
                        {booking.address?.city}, {booking.address?.governorate}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {CHAT_ELIGIBLE.has(booking.status) ? (
                      <Link href={`/provider/chat/${booking._id}`}>
                        <Button variant="outline" size="sm">
                          <MessageSquare className="h-4 w-4" />
                          Chat
                        </Button>
                      </Link>
                    ) : null}
                    <Link href={`/provider/bookings/${booking._id}`}>
                      <Button size="sm">
                        Manage Visit
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
