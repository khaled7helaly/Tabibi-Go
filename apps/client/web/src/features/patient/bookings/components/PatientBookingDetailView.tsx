"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  MessageSquare,
  XCircle,
  Star
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Textarea } from "@/components/ui/Textarea";
import { Skeleton } from "@/components/ui/Skeleton";
import { FormField } from "@/components/forms/FormField";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { RatingStars } from "@/components/shared/RatingStars";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { useToast } from "@/hooks/useToast";
import { formatCurrency, formatDateTime } from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import type {
  BookingRatingItem,
  PublicProviderSummary,
  ServiceItem,
  TimeProposalItem
} from "@/types";
import { usePatientBookingDetail } from "../hooks/usePatientBookingDetail";
import { patientBookingsService } from "../services/patientBookings.service";
import { rateBookingSchema } from "../schemas/booking.schemas";

const CANCELLABLE = new Set(["pending_provider", "confirmed", "upcoming"]);
const CHAT_ELIGIBLE = new Set(["confirmed", "upcoming", "in_progress", "completed"]);

export function PatientBookingDetailView({ bookingId }: { bookingId: string }) {
  const { toast } = useToast();
  const { booking, isLoading, error, reload } = usePatientBookingDetail(bookingId);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showProposalCancelModal, setShowProposalCancelModal] = useState(false);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const handleCancelBooking = async (reason?: string) => {
    if (!reason) return;
    setIsMutating(true);
    try {
      await patientBookingsService.cancelBooking(bookingId, reason);
      toast({ variant: "info", title: "Booking cancelled" });
      setShowCancelModal(false);
      await reload();
    } catch (err) {
      toast({
        variant: "error",
        title: "Unable to cancel booking",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsMutating(false);
    }
  };

  const handleProposalAction = async (
    action: "accept" | "decline" | "cancel",
    reason?: string
  ) => {
    setIsMutating(true);
    try {
      await patientBookingsService.answerTimeProposal(bookingId, {
        action,
        reason
      });
      toast({
        variant: "success",
        title: `Time proposal ${action === "accept" ? "accepted" : action === "decline" ? "declined" : "cancelled"}`
      });
      setShowProposalCancelModal(false);
      await reload();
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

  const handleRateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRatingError(null);

    const parsed = rateBookingSchema.safeParse({ stars, comment });
    if (!parsed.success) {
      setRatingError(parsed.error.issues[0]?.message || "Invalid rating.");
      return;
    }

    setIsMutating(true);
    try {
      await patientBookingsService.rateBooking(bookingId, parsed.data);
      toast({
        variant: "success",
        title: "Thank you for your feedback!"
      });
      await reload();
    } catch (err) {
      setRatingError(extractErrorMessage(err));
    } finally {
      setIsMutating(false);
    }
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

  const provider =
    typeof booking.providerId === "object" && booking.providerId !== null
      ? (booking.providerId as PublicProviderSummary)
      : null;

  const service =
    typeof booking.serviceId === "object" && booking.serviceId !== null
      ? (booking.serviceId as Partial<ServiceItem>)
      : null;

  const proposal =
    typeof booking.timeProposalId === "object" &&
    booking.timeProposalId !== null
      ? (booking.timeProposalId as TimeProposalItem)
      : null;

  const existingRating =
    typeof booking.ratingId === "object" && booking.ratingId !== null
      ? (booking.ratingId as BookingRatingItem)
      : null;

  return (
    <div className="space-y-6">
      <Link
        href="/patient/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Bookings
      </Link>

      <PageHeader
        title={service?.title || "Home Healthcare Booking"}
        badge={<StatusBadge status={booking.status} />}
        description={`Booked on ${formatDateTime(booking.createdAt)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {CHAT_ELIGIBLE.has(booking.status) ? (
              <Link href={`/patient/chat/${booking._id}`}>
                <Button>
                  <MessageSquare className="h-4 w-4" />
                  Open Booking Chat
                </Button>
              </Link>
            ) : null}
            {CANCELLABLE.has(booking.status) ? (
              <Button
                variant="outline"
                onClick={() => setShowCancelModal(true)}
                className="text-rose-600 hover:bg-rose-50"
              >
                <XCircle className="h-4 w-4" />
                Cancel Booking
              </Button>
            ) : null}
          </div>
        }
      />

      {proposal && proposal.status === "pending" ? (
        <Alert variant="warning" title="Provider Proposed a New Visit Time">
          <p>
            New proposed time:{" "}
            <strong>{formatDateTime(proposal.proposedScheduledAt)}</strong>{" "}
            (original: {formatDateTime(proposal.originalScheduledAt)}). Expires{" "}
            {formatDateTime(proposal.expiresAt)}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              isLoading={isMutating}
              onClick={() => void handleProposalAction("accept")}
            >
              Accept New Time
            </Button>
            <Button
              size="sm"
              variant="outline"
              isLoading={isMutating}
              onClick={() => void handleProposalAction("decline")}
            >
              Keep Original Time
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={isMutating}
              onClick={() => setShowProposalCancelModal(true)}
            >
              Cancel Booking
            </Button>
          </div>
        </Alert>
      ) : null}

      {booking.rejectionReason ? (
        <Alert variant="danger" title="Provider Rejection Reason">
          {booking.rejectionReason}
        </Alert>
      ) : null}

      {booking.cancellationReason ? (
        <Alert variant="warning" title="Cancellation Details">
          Cancelled by {booking.cancelledBy || "user"}: {booking.cancellationReason}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Visit Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5">
                <Calendar className="mt-0.5 h-4 w-4 text-teal-700" />
                <div>
                  <p className="text-xs text-slate-500">Scheduled Date &amp; Time</p>
                  <p className="font-semibold text-slate-900">
                    {formatDateTime(booking.scheduledAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5">
                <Clock className="mt-0.5 h-4 w-4 text-teal-700" />
                <div>
                  <p className="text-xs text-slate-500">Duration &amp; Fee</p>
                  <p className="font-semibold text-slate-900">
                    {booking.durationMinutes} mins •{" "}
                    {formatCurrency(
                      booking.priceSnapshot,
                      booking.currencySnapshot
                    )}{" "}
                    (Cash)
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
                    Note: {booking.address.locationNotes}
                  </p>
                ) : null}
              </div>
            </div>

            {booking.patientNotes ? (
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs font-medium text-slate-500">Visit Notes</p>
                <p className="mt-1 text-slate-700">{booking.patientNotes}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          {provider ? (
            <Card>
              <CardHeader>
                <CardTitle>Assigned Practitioner</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <Avatar
                    src={provider.photoUrl}
                    name={provider.fullName}
                    size="lg"
                  />
                  <div>
                    <p className="font-semibold text-slate-900">
                      {provider.fullName}
                    </p>
                    <RatingStars rating={provider.ratingAvg || 0} />
                    {provider.yearsOfExperience !== undefined ? (
                      <p className="text-xs text-slate-500">
                        {provider.yearsOfExperience} years experience
                      </p>
                    ) : null}
                  </div>
                </div>
                {provider._id ? (
                  <Link href={`/providers/${provider._id}`}>
                    <Button variant="outline" size="sm" className="w-full">
                      View Public Profile
                    </Button>
                  </Link>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {booking.status === "completed" ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-amber-500" />
                  Rate Your Care Experience
                </CardTitle>
                <CardDescription>
                  Your review helps maintain high clinical quality on Tabibi Go.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {existingRating ? (
                  <div className="space-y-2">
                    <RatingStars rating={existingRating.stars} size="md" />
                    {existingRating.comment ? (
                      <p className="text-sm text-slate-700">
                        &ldquo;{existingRating.comment}&rdquo;
                      </p>
                    ) : null}
                    <p className="text-xs text-slate-400">
                      Submitted {formatDateTime(existingRating.createdAt)}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleRateSubmit} className="space-y-4">
                    {ratingError ? (
                      <Alert variant="danger">{ratingError}</Alert>
                    ) : null}
                    <div>
                      <p className="mb-1.5 text-sm font-medium text-slate-800">
                        Rating
                      </p>
                      <RatingStars
                        rating={stars}
                        size="md"
                        interactive
                        onSelect={setStars}
                      />
                    </div>
                    <FormField id="rate-comment" label="Review Comment (Optional)">
                      <Textarea
                        id="rate-comment"
                        rows={3}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Share how the visit went..."
                      />
                    </FormField>
                    <Button type="submit" isLoading={isMutating} className="w-full">
                      Submit Rating
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleCancelBooking}
        title="Cancel Home Visit Booking"
        description="Please provide a reason for cancelling this scheduled visit."
        confirmLabel="Confirm Cancellation"
        confirmVariant="danger"
        requireReason
        isLoading={isMutating}
      />

      <ConfirmDialog
        open={showProposalCancelModal}
        onClose={() => setShowProposalCancelModal(false)}
        onConfirm={(reason) => handleProposalAction("cancel", reason)}
        title="Cancel Booking Instead of Rescheduling"
        confirmLabel="Cancel Booking"
        confirmVariant="danger"
        requireReason
        isLoading={isMutating}
      />
    </div>
  );
}
