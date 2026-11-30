"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  CalendarCheck,
  Bell,
  PlusCircle,
  Search,
  ArrowRight,
  ShieldAlert
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { formatCurrency, formatDateTime } from "@/lib/utils/format";
import { patientRequestsService } from "../requests/services/patientRequests.service";
import { patientBookingsService } from "../bookings/services/patientBookings.service";
import { patientProfileService, type PatientProfileEvaluation } from "../profile/services/patientProfile.service";
import { patientNotificationsService } from "../notifications/services/patientNotifications.service";
import type { BookingItem, PatientRequestItem, ServiceCatalogItem, ServiceItem } from "@/types";

export function PatientDashboardView() {
  const [profileEval, setProfileEval] = useState<PatientProfileEvaluation | null>(null);
  const [requests, setRequests] = useState<PatientRequestItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      patientProfileService.getProfile(),
      patientRequestsService.listRequests(1, 5),
      patientBookingsService.listBookings({ page: 1, limit: 5 }),
      patientNotificationsService.list({ limit: 1 })
    ]).then(([profRes, reqRes, bookRes, notifRes]) => {
      if (!active) return;
      if (profRes.status === "fulfilled") setProfileEval(profRes.value.data);
      if (reqRes.status === "fulfilled") setRequests(reqRes.value.data || []);
      if (bookRes.status === "fulfilled") setBookings(bookRes.value.data || []);
      if (notifRes.status === "fulfilled") {
        setUnreadNotifications(notifRes.value.unreadCount || 0);
      }
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      </div>
    );
  }

  const openRequestsCount = requests.filter((r) => r.status === "open").length;
  const activeBookingsCount = bookings.filter((b) =>
    ["pending_provider", "confirmed", "upcoming", "in_progress"].includes(b.status)
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome${profileEval?.profile?.fullName ? `, ${profileEval.profile.fullName}` : ""}`}
        description="Manage your home healthcare requests, provider selections, and active visits."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/services">
              <Button variant="outline" size="sm">
                <Search className="h-4 w-4" />
                Browse Services
              </Button>
            </Link>
            <Link href="/patient/requests/new">
              <Button size="sm">
                <PlusCircle className="h-4 w-4" />
                Create Care Request
              </Button>
            </Link>
          </div>
        }
      />

      {profileEval && profileEval.completeness < 100 ? (
        <Alert variant="warning" title="Complete your patient profile">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Your profile is {profileEval.completeness}% complete. Add missing
              details ({profileEval.missingFields.join(", ")}) for smoother home
              visits.
            </span>
            <Link href="/patient/profile">
              <Button variant="outline" size="sm">
                <ShieldAlert className="h-4 w-4" />
                Update Profile
              </Button>
            </Link>
          </div>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Open Requests</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {openRequestsCount}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <ClipboardList className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Active Bookings</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {activeBookingsCount}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <CalendarCheck className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Unread Notifications
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {unreadNotifications}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <Bell className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Care Requests</CardTitle>
              <CardDescription>Review incoming provider offers</CardDescription>
            </div>
            <Link href="/patient/requests">
              <Button variant="ghost" size="sm">
                View All <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {requests.length === 0 ? (
              <p className="text-sm text-slate-500">No service requests posted yet.</p>
            ) : (
              requests.map((req) => {
                const cat =
                  typeof req.catalogId === "object" && req.catalogId !== null
                    ? (req.catalogId as ServiceCatalogItem)
                    : null;
                return (
                  <Link
                    key={req._id}
                    href={`/patient/requests/${req._id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {cat?.name || "Care Request"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {req.offersCount ?? 0} offers •{" "}
                        {formatDateTime(req.preferredTime?.from)}
                      </p>
                    </div>
                    <StatusBadge status={req.status} />
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Bookings</CardTitle>
              <CardDescription>Confirmed &amp; upcoming visits</CardDescription>
            </div>
            <Link href="/patient/bookings">
              <Button variant="ghost" size="sm">
                View All <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {bookings.length === 0 ? (
              <p className="text-sm text-slate-500">No bookings yet.</p>
            ) : (
              bookings.map((b) => {
                const srv =
                  typeof b.serviceId === "object" && b.serviceId !== null
                    ? (b.serviceId as Partial<ServiceItem>)
                    : null;
                return (
                  <Link
                    key={b._id}
                    href={`/patient/bookings/${b._id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {srv?.title || "Home Care Booking"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDateTime(b.scheduledAt)} •{" "}
                        {formatCurrency(b.priceSnapshot, b.currencySnapshot)}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
