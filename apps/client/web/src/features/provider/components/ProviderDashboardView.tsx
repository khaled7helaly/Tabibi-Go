"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Inbox,
  CalendarCheck,
  BriefcaseMedical,
  Bell,
  ArrowRight,
  FileCheck2
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { formatDateTime } from "@/lib/utils/format";
import { providerProfileService } from "../profile/services/providerProfile.service";
import { providerApplicationsService } from "../applications/services/providerApplications.service";
import { providerBookingsService } from "../bookings/services/providerBookings.service";
import { providerServicesService } from "../services/services/providerServices.service";
import { providerNotificationsService } from "../notifications/services/providerNotifications.service";
import { extractErrorMessage } from "@/lib/utils/errors";
import type {
  BookingItem,
  OfferItem,
  PatientProfile,
  ProviderProfile,
  ServiceItem
} from "@/types";

export function ProviderDashboardView() {
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [totalOffers, setTotalOffers] = useState(0);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      providerProfileService.getProfileSafe(),
      providerApplicationsService.listOwnOffers(1, 5),
      providerBookingsService.listBookings({ page: 1, limit: 5 }),
      providerServicesService.listMyServices(),
      providerNotificationsService.list({ limit: 1 })
    ]).then(([profRes, offerRes, bookRes, srvRes, notifRes]) => {
      if (!active) return;

      const failures: string[] = [];

      if (profRes.status === "fulfilled") {
        setProfile(profRes.value);
      } else {
        failures.push(extractErrorMessage(profRes.reason));
      }

      if (offerRes.status === "fulfilled") {
        const nextOffers = offerRes.value.data || [];
        setOffers(nextOffers);
        setTotalOffers(offerRes.value.pagination?.total ?? nextOffers.length);
      } else {
        failures.push(extractErrorMessage(offerRes.reason));
      }

      if (bookRes.status === "fulfilled") {
        setBookings(bookRes.value.data || []);
      } else {
        failures.push(extractErrorMessage(bookRes.reason));
      }

      if (srvRes.status === "fulfilled") {
        setServices(srvRes.value.data || []);
      } else {
        failures.push(extractErrorMessage(srvRes.reason));
      }

      if (notifRes.status === "fulfilled") {
        setUnreadNotifications(notifRes.value.unreadCount || 0);
      } else {
        failures.push(extractErrorMessage(notifRes.reason));
      }

      if (
        profRes.status === "rejected" &&
        offerRes.status === "rejected" &&
        bookRes.status === "rejected" &&
        srvRes.status === "rejected"
      ) {
        setError(failures[0] || "Unable to load provider dashboard data.");
      } else {
        setError(null);
      }

      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      </div>
    );
  }

  const activeBookings = bookings.filter((b) =>
    ["pending_provider", "confirmed", "upcoming", "in_progress"].includes(b.status)
  );
  const publishedServicesCount = services.filter(
    (s) => s.publicationStatus === "published"
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Provider Dashboard${profile?.fullName ? ` — ${profile.fullName}` : ""}`}
        description="Review patient care requests, manage appointments, and keep your clinical profile updated."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/provider/schedule">
              <Button variant="outline" size="sm">
                Manage Schedule
              </Button>
            </Link>
            <Link href="/provider/applications">
              <Button variant="secondary" size="sm">
                <Inbox className="h-4 w-4" />
                Open Patient Requests
              </Button>
            </Link>
          </div>
        }
      />

      {error ? (
        <Alert variant="danger" title="Dashboard Unavailable">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={handleRetry}>
              Retry
            </Button>
          </div>
        </Alert>
      ) : !profile ? (
        <Alert variant="warning" title="Complete Your Clinical Profile">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Start by selecting your healthcare profession and completing your
              profile, then upload your credentials.
            </span>
            <Link href="/provider/profile">
              <Button size="sm">Complete Profile</Button>
            </Link>
          </div>
        </Alert>
      ) : !profile.isApproved ? (
        <Alert variant="info" title="Credential Verification Required">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Upload your MOHP practice license, syndicate card, and National ID
              and submit your verification application to receive patient requests.
            </span>
            <Link href="/provider/documents">
              <Button size="sm" variant="outline">
                <FileCheck2 className="h-4 w-4" />
                Documents &amp; Application
              </Button>
            </Link>
          </div>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Submitted Offers</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {totalOffers}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <Inbox className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Active Visits</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {activeBookings.length}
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
                Published Services
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {publishedServicesCount}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-800">
              <BriefcaseMedical className="h-5 w-5" />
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
              <CardTitle>Recent Patient Bookings</CardTitle>
              <CardDescription>Visits awaiting confirmation or scheduled</CardDescription>
            </div>
            <Link href="/provider/bookings">
              <Button variant="ghost" size="sm">
                View All <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {bookings.length === 0 ? (
              <p className="text-sm text-slate-500">No bookings assigned yet.</p>
            ) : (
              bookings.map((b) => {
                const patient =
                  typeof b.patientId === "object" && b.patientId !== null
                    ? (b.patientId as Partial<PatientProfile>)
                    : null;
                const srv =
                  typeof b.serviceId === "object" && b.serviceId !== null
                    ? (b.serviceId as Partial<ServiceItem>)
                    : null;
                return (
                  <Link
                    key={b._id}
                    href={`/provider/bookings/${b._id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {srv?.title || "Home Care Visit"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {patient?.fullName || "Patient"} •{" "}
                        {formatDateTime(b.scheduledAt)}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Applications / Offers</CardTitle>
              <CardDescription>Patient responses to your proposals</CardDescription>
            </div>
            <Link href="/provider/applications">
              <Button variant="ghost" size="sm">
                View All <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {offers.length === 0 ? (
              <p className="text-sm text-slate-500">
                No offers submitted yet. Browse open patient requests to apply.
              </p>
            ) : (
              offers.map((o) => (
                <Link
                  key={o._id}
                  href="/provider/applications"
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-slate-900">
                      Proposed Visit: {formatDateTime(o.availableAt)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {o.durationMinutes} mins • {o.price} EGP
                    </p>
                  </div>
                  <StatusBadge status={o.status} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
