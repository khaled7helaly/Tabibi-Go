"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin, Clock, CheckCircle2, Undo2 } from "lucide-react";
import { SERVICE_DURATION_OPTIONS } from "@/constants/locations";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { FormField } from "@/components/forms/FormField";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { useToast } from "@/hooks/useToast";
import {
  defaultFutureDateTimeLocal,
  formatCurrency,
  formatDateTime,
  toDateTimeLocalValue
} from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { ServiceCatalogItem } from "@/types";
import {
  providerApplicationsService,
  type ProviderRequestDetailData
} from "../services/providerApplications.service";
import { sendOfferSchema } from "../schemas/application.schemas";

export function ProviderApplicationDetailView({
  applicationId
}: {
  applicationId: string;
}) {
  const { toast } = useToast();
  const [detail, setDetail] = useState<ProviderRequestDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [price, setPrice] = useState("");
  const [availableAt, setAvailableAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await providerApplicationsService.getRequestDetail(applicationId);
      setDetail(res.data);
      if (res.data.request?.preferredTime?.from) {
        const pref = new Date(res.data.request.preferredTime.from);
        const minValid = new Date(Date.now() + 2.5 * 60 * 60 * 1000);
        setAvailableAt(
          toDateTimeLocalValue(pref > minValid ? pref : minValid)
        );
      } else {
        setAvailableAt((prev) => prev || defaultFutureDateTimeLocal(4));
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    let active = true;
    providerApplicationsService
      .getRequestDetail(applicationId)
      .then((res) => {
        if (!active) return;
        setDetail(res.data);
        setError(null);
        if (res.data.request?.preferredTime?.from) {
          const pref = new Date(res.data.request.preferredTime.from);
          const minValid = new Date(Date.now() + 2.5 * 60 * 60 * 1000);
          setAvailableAt(
            toDateTimeLocalValue(pref > minValid ? pref : minValid)
          );
        } else {
          setAvailableAt((prev) => prev || defaultFutureDateTimeLocal(4));
        }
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
  }, [applicationId]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const parsed = sendOfferSchema.safeParse({
      price,
      availableAt,
      durationMinutes,
      message
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await providerApplicationsService.sendOffer(applicationId, {
        price: parsed.data.price,
        availableAt: new Date(parsed.data.availableAt).toISOString(),
        durationMinutes: parsed.data.durationMinutes,
        message: parsed.data.message || undefined
      });
      toast({
        variant: "success",
        title: "Application submitted",
        description: "The patient has been notified of your proposed date & fee."
      });
      await load();
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    if (!detail?.myOffer) return;
    setIsSubmitting(true);
    try {
      await providerApplicationsService.withdrawOffer(detail.myOffer._id);
      toast({ variant: "info", title: "Offer withdrawn" });
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Unable to withdraw",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsSubmitting(false);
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

  if (error || !detail) {
    return <Alert variant="danger">{error || "Request not found."}</Alert>;
  }

  const { request, myOffer } = detail;
  const catalog =
    typeof request.catalogId === "object" && request.catalogId !== null
      ? (request.catalogId as ServiceCatalogItem)
      : null;

  const durationChoices =
    catalog?.durationOptions && catalog.durationOptions.length > 0
      ? catalog.durationOptions
      : [...SERVICE_DURATION_OPTIONS];

  return (
    <div className="space-y-6">
      <Link
        href="/provider/applications"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Applications
      </Link>

      <PageHeader
        title={catalog?.name || "Patient Service Request"}
        badge={<StatusBadge status={request.status} />}
        description={`Posted ${formatDateTime(request.createdAt)}`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Request Summary</CardTitle>
            <CardDescription>
              Exact street address is unlocked only if the patient confirms your
              application.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="leading-relaxed text-slate-700">{request.description}</p>

            <div className="space-y-2.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-teal-700" />
                <span>
                  Patient Preferred Window:{" "}
                  <strong>{formatDateTime(request.preferredTime?.from)}</strong>
                  {request.preferredTime?.to
                    ? ` – ${formatDateTime(request.preferredTime.to)}`
                    : ""}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-700" />
                <span>
                  Area: <strong>{request.address?.city}, {request.address?.governorate}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-teal-700" />
                <span>
                  Request Expires: <strong>{formatDateTime(request.expiresAt)}</strong>
                </span>
              </div>
            </div>

            {request.budget ? (
              <div className="rounded-xl bg-teal-50 p-3 text-xs font-semibold text-teal-900">
                Patient Max Budget: {formatCurrency(request.budget)}
              </div>
            ) : null}
            {catalog?.priceReference?.max ? (
              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                Catalog Price Ceiling: {formatCurrency(catalog.priceReference.max)}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Your Application / Proposal</CardTitle>
          </CardHeader>
          <CardContent>
            {myOffer && myOffer.status !== "withdrawn" ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">
                    Application Status
                  </span>
                  <StatusBadge status={myOffer.status} />
                </div>

                <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
                  <p>
                    Proposed Visit Time:{" "}
                    <strong>{formatDateTime(myOffer.availableAt)}</strong>
                  </p>
                  <p>
                    Duration: <strong>{myOffer.durationMinutes} minutes</strong>
                  </p>
                  <p>
                    Proposed Fee: <strong>{formatCurrency(myOffer.price)}</strong>
                  </p>
                  {myOffer.message ? (
                    <p className="text-slate-600">Note: {myOffer.message}</p>
                  ) : null}
                </div>

                {myOffer.status === "accepted" && request.assignedBookingId ? (
                  <Alert variant="success" title="Application Accepted!">
                    <div className="space-y-2">
                      <p className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" />
                        The patient selected your proposal and confirmed the booking.
                      </p>
                      <Link href={`/provider/bookings/${request.assignedBookingId}`}>
                        <Button size="sm">Open Confirmed Booking</Button>
                      </Link>
                    </div>
                  </Alert>
                ) : null}

                {myOffer.status === "sent" ? (
                  <Button
                    variant="outline"
                    onClick={handleWithdraw}
                    isLoading={isSubmitting}
                    className="text-rose-600 hover:bg-rose-50"
                  >
                    <Undo2 className="h-4 w-4" />
                    Withdraw Application
                  </Button>
                ) : null}
              </div>
            ) : request.status !== "open" ? (
              <Alert variant="warning">
                This request is currently <strong>{request.status}</strong> and no
                longer accepting applications.
              </Alert>
            ) : (
              <form onSubmit={handleApply} className="space-y-4" noValidate>
                {submitError ? <Alert variant="danger">{submitError}</Alert> : null}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    id="offer-price"
                    label="Proposed Fee (EGP)"
                    required
                    error={fieldErrors.price}
                  >
                    <Input
                      id="offer-price"
                      type="number"
                      min={1}
                      placeholder="e.g. 400"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      hasError={Boolean(fieldErrors.price)}
                    />
                  </FormField>

                  <FormField
                    id="offer-duration"
                    label="Session Duration"
                    required
                    error={fieldErrors.durationMinutes}
                  >
                    <Select
                      id="offer-duration"
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                    >
                      {durationChoices.map((mins) => (
                        <option key={mins} value={mins}>
                          {mins} minutes
                        </option>
                      ))}
                    </Select>
                  </FormField>
                </div>

                <FormField
                  id="offer-availableAt"
                  label="Proposed Date & Time"
                  required
                  hint="Must align with patient's preferred window and be >= 2 hours from now."
                  error={fieldErrors.availableAt}
                >
                  <Input
                    id="offer-availableAt"
                    type="datetime-local"
                    value={availableAt}
                    onChange={(e) => setAvailableAt(e.target.value)}
                    hasError={Boolean(fieldErrors.availableAt)}
                  />
                </FormField>

                <FormField
                  id="offer-message"
                  label="Message to Patient (Optional)"
                  error={fieldErrors.message}
                >
                  <Textarea
                    id="offer-message"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Introduce your relevant experience and preparation notes..."
                  />
                </FormField>

                <Button type="submit" className="w-full" isLoading={isSubmitting}>
                  Submit Application
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
