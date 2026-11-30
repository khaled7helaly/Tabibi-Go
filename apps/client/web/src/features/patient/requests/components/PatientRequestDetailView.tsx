"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  UserCheck
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { RatingStars } from "@/components/shared/RatingStars";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { useToast } from "@/hooks/useToast";
import { formatCurrency, formatDateTime } from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { OfferItem, PublicProviderSummary, ServiceCatalogItem } from "@/types";
import { usePatientRequestDetail } from "../hooks/usePatientRequestDetail";
import { patientRequestsService } from "../services/patientRequests.service";

export function PatientRequestDetailView({ requestId }: { requestId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const { detail, isLoading, error, reload } = usePatientRequestDetail(requestId);

  const [selectedOffer, setSelectedOffer] = useState<OfferItem | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isMutating, setIsMutating] = useState(false);

  const handleAcceptOffer = async () => {
    if (!selectedOffer) return;
    setIsMutating(true);
    try {
      const res = await patientRequestsService.acceptOffer(
        requestId,
        selectedOffer._id
      );
      toast({
        variant: "success",
        title: "Booking confirmed!",
        description:
          "Provider selected. Other pending offers have been automatically closed."
      });
      setSelectedOffer(null);
      router.push(`/patient/bookings/${res.data.booking._id}`);
    } catch (err) {
      toast({
        variant: "error",
        title: "Could not confirm booking",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsMutating(false);
    }
  };

  const handleCancelRequest = async (reason?: string) => {
    if (!reason) return;
    setIsMutating(true);
    try {
      await patientRequestsService.cancelRequest(requestId, reason);
      toast({
        variant: "info",
        title: "Request cancelled",
        description: "Your service request has been closed."
      });
      setShowCancelModal(false);
      await reload();
    } catch (err) {
      toast({
        variant: "error",
        title: "Cancellation failed",
        description: extractErrorMessage(err)
      });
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

  if (error || !detail) {
    return <Alert variant="danger">{error || "Service request not found."}</Alert>;
  }

  const { request, offers } = detail;
  const catalog =
    typeof request.catalogId === "object" && request.catalogId !== null
      ? (request.catalogId as ServiceCatalogItem)
      : null;

  return (
    <div className="space-y-6">
      <Link
        href="/patient/requests"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Requests
      </Link>

      <PageHeader
        title={catalog?.name || "Service Request"}
        badge={<StatusBadge status={request.status} />}
        description={`Created ${formatDateTime(request.createdAt)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {request.assignedBookingId ? (
              <Link href={`/patient/bookings/${request.assignedBookingId}`}>
                <Button>Open Confirmed Booking</Button>
              </Link>
            ) : null}
            {request.status === "open" ? (
              <Button
                variant="outline"
                onClick={() => setShowCancelModal(true)}
                className="text-rose-600 hover:bg-rose-50"
              >
                <XCircle className="h-4 w-4" />
                Cancel Request
              </Button>
            ) : null}
          </div>
        }
      />

      <Card>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed text-slate-700">
            {request.description}
          </p>
          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-teal-700" />
              <span>
                Preferred: <strong>{formatDateTime(request.preferredTime?.from)}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-teal-700" />
              <span>
                {request.address?.street}, {request.address?.city},{" "}
                {request.address?.governorate}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-teal-700" />
              <span>
                Expires: <strong>{formatDateTime(request.expiresAt)}</strong>
              </span>
            </div>
          </div>
          {request.cancellationReason ? (
            <Alert variant="warning" title="Cancellation Reason">
              {request.cancellationReason}
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Provider Applications ({offers.length})</CardTitle>
          <CardDescription>
            Review practitioner profiles, ratings, proposed appointment times, and
            select one provider to confirm your home visit.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {offers.length === 0 ? (
            <EmptyState
              title="Waiting for provider applications"
              description="Verified healthcare providers in your area can review your request and submit proposed dates and prices."
            />
          ) : (
            <div className="space-y-4">
              {offers.map((offer) => {
                const provider =
                  typeof offer.providerId === "object" &&
                  offer.providerId !== null
                    ? (offer.providerId as PublicProviderSummary)
                    : null;

                return (
                  <div
                    key={offer._id}
                    className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/40 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-4">
                      <Avatar
                        src={provider?.photoUrl}
                        name={provider?.fullName || "Provider"}
                        size="lg"
                      />
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-slate-900">
                            {provider?.fullName || "Healthcare Provider"}
                          </h3>
                          <StatusBadge status={offer.status} />
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                          <RatingStars
                            rating={provider?.ratingAvg || 0}
                            count={provider?.ratingCount || 0}
                          />
                          {provider?.yearsOfExperience !== undefined ? (
                            <span>{provider.yearsOfExperience} yrs exp</span>
                          ) : null}
                          {provider?._id ? (
                            <Link
                              href={`/providers/${provider._id}`}
                              className="font-medium text-teal-700 hover:underline"
                            >
                              View Public Profile
                            </Link>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 pt-1">
                          <span>
                            Proposed Date/Time:{" "}
                            <strong>{formatDateTime(offer.availableAt)}</strong>
                          </span>
                          <span>
                            Duration: <strong>{offer.durationMinutes} mins</strong>
                          </span>
                          <span className="rounded-md bg-teal-50 px-2 py-0.5 font-bold text-teal-800">
                            {formatCurrency(offer.price)}
                          </span>
                        </div>

                        {offer.message ? (
                          <p className="pt-1 text-sm text-slate-600">
                            &ldquo;{offer.message}&rdquo;
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {request.status === "open" && offer.status === "sent" ? (
                      <Button
                        onClick={() => setSelectedOffer(offer)}
                        className="shrink-0"
                      >
                        <UserCheck className="h-4 w-4" />
                        Select Provider
                      </Button>
                    ) : offer.status === "accepted" ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Selected for Booking
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(selectedOffer)}
        onClose={() => setSelectedOffer(null)}
        onConfirm={handleAcceptOffer}
        title="Confirm Provider Selection"
        description={
          selectedOffer
            ? `Selecting this provider confirms your booking at ${formatDateTime(
                selectedOffer.availableAt
              )} for ${formatCurrency(
                selectedOffer.price
              )} and automatically closes all other applications.`
            : undefined
        }
        confirmLabel="Confirm & Create Booking"
        isLoading={isMutating}
      />

      <ConfirmDialog
        open={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleCancelRequest}
        title="Cancel Service Request"
        description="Cancelling this request will reject all active offers."
        confirmLabel="Cancel Request"
        confirmVariant="danger"
        requireReason
        reasonLabel="Cancellation Reason"
        isLoading={isMutating}
      />
    </div>
  );
}
