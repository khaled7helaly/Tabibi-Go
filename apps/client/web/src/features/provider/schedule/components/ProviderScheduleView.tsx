"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, Plus, Trash2, ArrowRight } from "lucide-react";
import { WEEKDAYS } from "@/constants/locations";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { useToast } from "@/hooks/useToast";
import { formatDateTime } from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import type {
  BookingItem,
  PatientProfile,
  ProviderAvailabilitySlot,
  ServiceItem,
  Weekday
} from "@/types";
import { providerScheduleService } from "../services/providerSchedule.service";
import { scheduleSchema } from "../schemas/schedule.schemas";

export function ProviderScheduleView() {
  const { toast } = useToast();
  const [hasProfile, setHasProfile] = useState(true);
  const [slots, setSlots] = useState<ProviderAvailabilitySlot[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      providerScheduleService.getProfileSafe(),
      providerScheduleService.listUpcomingBookings()
    ])
      .then(([profile, bookingsRes]) => {
        if (!active) return;
        if (!profile) {
          setHasProfile(false);
        } else {
          setHasProfile(true);
          setSlots(profile.availability || []);
        }
        setBookings(
          (bookingsRes.data || []).filter((b) =>
            ["pending_provider", "confirmed", "upcoming", "in_progress"].includes(
              b.status
            )
          )
        );
        setError(null);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const addSlot = () => {
    setSlots((prev) => [
      ...prev,
      { day: "saturday", startTime: "09:00", endTime: "17:00" }
    ]);
  };

  const updateSlot = (
    index: number,
    field: keyof ProviderAvailabilitySlot,
    value: string
  ) => {
    setSlots((prev) =>
      prev.map((slot, i) =>
        i === index ? { ...slot, [field]: value } : slot
      )
    );
  };

  const removeSlot = (index: number) => {
    setSlots((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = scheduleSchema.safeParse(slots);
    if (!parsed.success) {
      toast({
        variant: "error",
        title: "Invalid availability window",
        description: parsed.error.issues[0]?.message
      });
      return;
    }

    setIsSaving(true);
    try {
      await providerScheduleService.updateAvailability(parsed.data);
      toast({
        variant: "success",
        title: "Schedule saved",
        description: "Your weekly home-visit hours have been updated."
      });
    } catch (err) {
      toast({
        variant: "error",
        title: "Failed to save schedule",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule & Weekly Availability"
        description="Configure your recurring visiting hours and review upcoming scheduled home visits."
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {!hasProfile ? (
        <Alert variant="warning" title="Complete your clinical profile first">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Set your full name and medical profession before configuring weekly
              availability.
            </span>
            <Link href="/provider/profile">
              <Button size="sm">Complete Profile</Button>
            </Link>
          </div>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Weekly Visiting Hours</CardTitle>
              <CardDescription>
                Direct bookings verify against these availability windows.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={addSlot}
              disabled={!hasProfile}
            >
              <Plus className="h-4 w-4" />
              Add Window
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              {slots.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  No specific slots configured (open availability). Add windows to
                  restrict bookings to preferred days and hours.
                </p>
              ) : (
                <div className="space-y-3">
                  {slots.map((slot, idx) => (
                    <div
                      key={`${slot.day}-${idx}`}
                      className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-12 sm:items-center"
                    >
                      <Select
                        aria-label="Weekday"
                        value={slot.day}
                        onChange={(e) =>
                          updateSlot(idx, "day", e.target.value as Weekday)
                        }
                        className="sm:col-span-5"
                      >
                        {WEEKDAYS.map((d) => (
                          <option key={d.value} value={d.value}>
                            {d.label}
                          </option>
                        ))}
                      </Select>
                      <Input
                        type="time"
                        aria-label="Start time"
                        value={slot.startTime}
                        onChange={(e) =>
                          updateSlot(idx, "startTime", e.target.value)
                        }
                        className="sm:col-span-3"
                      />
                      <Input
                        type="time"
                        aria-label="End time"
                        value={slot.endTime}
                        onChange={(e) =>
                          updateSlot(idx, "endTime", e.target.value)
                        }
                        className="sm:col-span-3"
                      />
                      <button
                        type="button"
                        onClick={() => removeSlot(idx)}
                        aria-label="Remove slot"
                        className="flex items-center justify-center rounded-lg p-2 text-rose-600 hover:bg-rose-50 sm:col-span-1 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <Button
                type="submit"
                isLoading={isSaving}
                disabled={!hasProfile}
                className="w-full sm:w-auto"
              >
                Save Availability
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-teal-700" />
              Active Agenda ({bookings.length})
            </CardTitle>
            <CardDescription>
              Confirmed and pending visits requiring your attention.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {bookings.length === 0 ? (
              <p className="text-sm text-slate-500">
                No upcoming or pending appointments right now.
              </p>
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
                      <div className="flex items-center gap-2">
                        <StatusBadge status={b.status} />
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {srv?.title || "Home Visit"}
                        </p>
                      </div>
                      <p className="text-xs text-slate-600">
                        {formatDateTime(b.scheduledAt)} •{" "}
                        {patient?.fullName || "Patient"} ({b.durationMinutes}m)
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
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
