"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  MessageSquare,
  CheckCircle2,
  PlayCircle,
  XCircle,
  CalendarClock
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { FormField } from "@/components/forms/FormField";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { useToast } from "@/hooks/useToast";
import {
  defaultFutureDateTimeLocal,
  formatCurrency,
  formatDateTime
} from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { BookingItem, PatientProfile, ServiceItem } from "@/types";
import { providerBookingsService } from "../services/providerBookings.service";
import { proposeTimeSchema } from "../schemas/booking.schemas";

const CHAT_ELIGIBLE = new Set(["confirmed", "upcoming", "in_progress", "completed"]);
const CANCELLABLE = new Set(["pending_provider", "confirmed", "upcoming"]);

export function ProviderBookingDetailView({
  bookingId
}: {
  bookingId: string;
}) {
  const { toast } = useToast();
  const [booking, setBooking] = useState<BookingItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showProposeModal, setShowProposeModal] = useState(false);
  const [proposedTime, setProposedTime] = useState("");
  const [proposeError, setProposeError] = useState<string | undefined>();
  const [isMutating, setIsMutating] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await providerBookingsService.getBookingById(bookingId);
      setBooking(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setProposedTime((prev) => prev || defaultFutureDateTimeLocal(4));
      }
    });
    providerBookingsService
      .getBookingById(bookingId)
      .then((data) => {
        if (!active) return;
        setBooking(data);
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
  }, [bookingId]);

  const runAction = async (
    action: () => Promise<unknown>,
    successTitle: string
  ) => {
    setIsMutating(true);
    try {
      await action();
      toast({ variant: "success", title: successTitle });
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Action failed",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsMutating(false);
    }
  };

  const handleProposeTime = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = proposeTimeSchema.safeParse({ scheduledAt: proposedTime });
    if (!parsed.success) {
      setProposeError(parsed.error.issues[0]?.message);
      return;
    }
    setProposeError(undefined);
    await runAction(
      () =>
        providerBookingsService.proposeTime(
          bookingId,
          new Date(parsed.data.scheduledAt).toISOString()
        ),
      "New visit time proposed to patient"
    );
    setShowProposeModal(false);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !booking) {
    return <Alert variant="danger">{error || "Booking not found."}</Alert>;
  }

  const patient =
    typeof booking.patientId === "object" && booking.patientId !== null
      ? (booking.patientId as Partial<PatientProfile>)
      : null;

  const service =
    typeof booking.serviceId === "object" && booking.serviceId !== null
      ? (booking.serviceId as Partial<ServiceItem>)
      : null;

  return (
    <div className="space-y-6">
      <Link
        href="/provider/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Provider Bookings
      </Link>

      <PageHeader
        title={service?.title || "Patient Visit Booking"}
        badge={<StatusBadge status={booking.status} />}
        description={`Booked ${formatDateTime(booking.createdAt)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {CHAT_ELIGIBLE.has(booking.status) ? (
              <Link href={`/provider/chat/${booking._id}`}>
                <Button variant="outline">
                  <MessageSquare className="h-4 w-4" />
                  Booking Chat
                </Button>
              </Link>
            ) : null}

            {booking.status === "pending_provider" ? (
              <>
                <Button
                  isLoading={isMutating}
                  onClick={() =>
                    void runAction(
                      () => providerBookingsService.acceptBooking(booking._id),
                      "Booking confirmed"
                    )
                  }
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Accept Booking
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowRejectModal(true)}
                  className="text-rose-600 hover:bg-rose-50"
                >
                  Decline
                </Button>
              </>
            ) : null}

            {["confirmed", "upcoming"].includes(booking.status) ? (
              <Button
                isLoading={isMutating}
                onClick={() =>
                  void runAction(
                    () => providerBookingsService.startBooking(booking._id),
                    "Visit marked as in progress"
                  )
                }
              >
                <PlayCircle className="h-4 w-4" />
                Start Visit
              </Button>
            ) : null}

            {booking.status === "in_progress" ? (
              <Button
                isLoading={isMutating}
                onClick={() =>
                  void runAction(
                    () => providerBookingsService.completeBooking(booking._id),
                    "Visit marked as completed"
                  )
                }
              >
                <CheckCircle2 className="h-4 w-4" />
                Complete Visit
              </Button>
            ) : null}

            {["pending_provider", "confirmed"].includes(booking.status) ? (
              <Button variant="outline" onClick={() => setShowProposeModal(true)}>
                <CalendarClock className="h-4 w-4" />
                Propose New Time
              </Button>
            ) : null}

            {CANCELLABLE.has(booking.status) ? (
              <Button
                variant="outline"
                onClick={() => setShowCancelModal(true)}
                className="text-rose-600 hover:bg-rose-50"
              >
                <XCircle className="h-4 w-4" />
                Cancel
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Appointment &amp; Location</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5">
                <Calendar className="mt-0.5 h-4 w-4 text-teal-700" />
                <div>
                  <p className="text-xs text-slate-500">Scheduled Time</p>
                  <p className="font-semibold text-slate-900">
                    {formatDateTime(booking.scheduledAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5">
                <Clock className="mt-0.5 h-4 w-4 text-teal-700" />
                <div>
                  <p className="text-xs text-slate-500">Duration &amp; Service Fee</p>
                  <p className="font-semibold text-slate-900">
                    {booking.durationMinutes} mins •{" "}
                    {formatCurrency(
                      booking.priceSnapshot,
                      booking.currencySnapshot
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5">
              <MapPin className="mt-0.5 h-4 w-4 text-teal-700" />
              <div>
                <p className="text-xs text-slate-500">Home Visit Address</p>
                <p className="font-medium text-slate-900">
                  {booking.address?.street}, {booking.address?.city},{" "}
                  {booking.address?.governorate}
                </p>
                {booking.address?.buildingNumber || booking.address?.apartmentNumber ? (
                  <p className="text-xs text-slate-600">
                    Building {booking.address.buildingNumber || "—"}, Apt{" "}
                    {booking.address.apartmentNumber || "—"}
                  </p>
                ) : null}
                {booking.address?.locationNotes ? (
                  <p className="mt-1 text-xs text-slate-500">
                    Notes: {booking.address.locationNotes}
                  </p>
                ) : null}
              </div>
            </div>

            {booking.patientNotes ? (
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs font-medium text-slate-500">Patient Notes</p>
                <p className="mt-1 text-slate-700">{booking.patientNotes}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Patient Clinical Context</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="font-semibold text-slate-900">
              {patient?.fullName || "Patient"}
            </p>
            {patient?.gender ? (
              <p className="text-xs text-slate-600 capitalize">
                Gender: {patient.gender}
              </p>
            ) : null}

            {patient?.healthInfo?.conditions &&
            patient.healthInfo.conditions.length > 0 ? (
              <div>
                <p className="text-xs font-medium text-slate-500">Conditions</p>
                <p className="text-slate-800">
                  {patient.healthInfo.conditions.join(", ")}
                </p>
              </div>
            ) : null}

            {patient?.healthInfo?.allergies &&
            patient.healthInfo.allergies.length > 0 ? (
              <div>
                <p className="text-xs font-medium text-slate-500">Allergies</p>
                <p className="text-rose-700">
                  {patient.healthInfo.allergies.join(", ")}
                </p>
              </div>
            ) : null}

            {patient?.healthInfo?.notes ? (
              <div>
                <p className="text-xs font-medium text-slate-500">Health Notes</p>
                <p className="text-slate-700">{patient.healthInfo.notes}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Modal
        open={showProposeModal}
        onClose={() => setShowProposeModal(false)}
        title="Propose a New Visit Time"
        description="The patient can accept your suggested time, decline, or cancel."
      >
        <form onSubmit={handleProposeTime} className="space-y-4">
          <FormField
            id="propose-time-input"
            label="Proposed Date & Time"
            required
            error={proposeError}
          >
            <Input
              id="propose-time-input"
              type="datetime-local"
              value={proposedTime}
              onChange={(e) => setProposedTime(e.target.value)}
              hasError={Boolean(proposeError)}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowProposeModal(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isMutating}>
              Send Time Proposal
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        onConfirm={async (reason) => {
          await runAction(
            () =>
              providerBookingsService.rejectBooking(
                booking._id,
                reason || "Declined by provider"
              ),
            "Booking declined"
          );
          setShowRejectModal(false);
        }}
        title="Decline Booking Request"
        confirmLabel="Decline Booking"
        confirmVariant="danger"
        requireReason
        isLoading={isMutating}
      />

      <ConfirmDialog
        open={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onConfirm={async (reason) => {
          if (!reason) return;
          await runAction(
            () => providerBookingsService.cancelBooking(booking._id, reason),
            "Booking cancelled"
          );
          setShowCancelModal(false);
        }}
        title="Cancel Scheduled Booking"
        confirmLabel="Cancel Booking"
        confirmVariant="danger"
        requireReason
        isLoading={isMutating}
      />
    </div>
  );
}
