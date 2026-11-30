"use client";

import React from "react";
import Link from "next/link";
import { ClipboardList, PlusCircle, Clock, MapPin, Users, ArrowRight } from "lucide-react";
import { usePagination } from "@/hooks/usePagination";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Pagination } from "@/components/shared/Pagination";
import { PageHeader } from "@/components/shared/PageHeader";
import { formatCurrency, formatDateTime } from "@/lib/utils/format";
import type { ServiceCatalogItem } from "@/types";
import { usePatientRequests } from "../hooks/usePatientRequests";

export function PatientRequestsListView() {
  const { page, setPage } = usePagination(1);
  const { requests, pagination, isLoading, error } = usePatientRequests(page);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Service Requests"
        description="Track your home-care requests, review incoming provider offers, and confirm your booking."
        actions={
          <Link href="/patient/requests/new">
            <Button>
              <PlusCircle className="h-4 w-4" />
              Create Service Request
            </Button>
          </Link>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No service requests yet"
          description="Create your first service request and let verified Nurses or Physical Therapists apply with their availability."
          action={
            <Link href="/patient/requests/new">
              <Button>Create Service Request</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const catalog =
              typeof req.catalogId === "object" && req.catalogId !== null
                ? (req.catalogId as ServiceCatalogItem)
                : null;

            return (
              <Card key={req._id} className="transition-shadow hover:shadow-sm">
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={req.status} />
                      <h2 className="text-base font-semibold text-slate-900">
                        {catalog?.name || "Home Care Request"}
                      </h2>
                      {req.budget ? (
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          Budget: {formatCurrency(req.budget)}
                        </span>
                      ) : null}
                    </div>

                    <p className="text-sm text-slate-600 line-clamp-2">
                      {req.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-teal-600" />
                        Preferred: {formatDateTime(req.preferredTime?.from)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-teal-600" />
                        {req.address?.city}, {req.address?.governorate}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-teal-800">
                        <Users className="h-3.5 w-3.5" />
                        {req.offersCount ?? 0} provider offer
                        {(req.offersCount ?? 0) === 1 ? "" : "s"}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {req.assignedBookingId ? (
                      <Link href={`/patient/bookings/${req.assignedBookingId}`}>
                        <Button variant="outline" size="sm">
                          View Booking
                        </Button>
                      </Link>
                    ) : null}
                    <Link href={`/patient/requests/${req._id}`}>
                      <Button size="sm">
                        View Applications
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
