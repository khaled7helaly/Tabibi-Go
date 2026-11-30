"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  Clock,
  MapPin,
  ShieldCheck,
  Calendar,
  ArrowLeft,
  CheckCircle2
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { FormField } from "@/components/forms/FormField";
import { RatingStars } from "@/components/shared/RatingStars";
import { AddressFields } from "@/components/shared/AddressFields";
import { addressSchema, isAtLeastTwoHoursFromNow } from "@/lib/validations/common";
import {
  defaultFutureDateTimeLocal,
  formatCurrency
} from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import type {
  Address,
  Profession,
  PublicProviderSummary,
  ServiceCategory,
  ServiceItem
} from "@/types";
import { publicServicesService } from "../services/services.service";

const directBookingSchema = z.object({
  scheduledAt: z
    .string()
    .min(1, "Please choose a preferred date and time.")
    .refine(
      isAtLeastTwoHoursFromNow,
      "Scheduled visit time must be at least 2 hours from now."
    ),
  address: addressSchema,
  patientNotes: z.string().trim().optional()
});

export function ServiceDetailView({ service }: { service: ServiceItem }) {
  const router = useRouter();
  const { user, status } = useAuth();
  const { toast } = useToast();

  const provider =
    typeof service.providerId === "object" && service.providerId !== null
      ? (service.providerId as PublicProviderSummary)
      : null;

  const profession =
    typeof service.professionId === "object" && service.professionId !== null
      ? (service.professionId as Profession)
      : null;

  const category =
    typeof service.categoryId === "object" && service.categoryId !== null
      ? (service.categoryId as ServiceCategory)
      : null;

  const [scheduledAt, setScheduledAt] = useState("");

  useEffect(() => {
    Promise.resolve().then(() => {
      setScheduledAt((prev) => prev || defaultFutureDateTimeLocal(4));
    });
  }, []);
  const [address, setAddress] = useState<Address>({
    governorate: service.serviceAreas?.[0]?.governorate || "",
    city: service.serviceAreas?.[0]?.city || "",
    street: "",
    buildingNumber: "",
    apartmentNumber: "",
    locationNotes: ""
  });
  const [patientNotes, setPatientNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const parsed = directBookingSchema.safeParse({
      scheduledAt,
      address,
      patientNotes
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsBooking(true);

    try {
      const res = await publicServicesService.createDirectBooking({
        serviceId: service._id,
        scheduledAt: new Date(parsed.data.scheduledAt).toISOString(),
        address: parsed.data.address,
        patientNotes: parsed.data.patientNotes || undefined
      });
      toast({
        variant: "success",
        title: "Booking request sent",
        description: "The provider has been notified to confirm your visit."
      });
      router.push(`/patient/bookings/${res.data._id}`);
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/services"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Services
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardContent className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                {profession ? <Badge tone="info">{profession.name}</Badge> : null}
                {category ? <Badge tone="neutral">{category.name}</Badge> : null}
                <Badge tone="success">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Home Visit Care
                </Badge>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {service.title}
                </h1>
                <div className="shrink-0 rounded-2xl bg-teal-50 px-4 py-2 text-right">
                  <p className="text-xs text-teal-700">Visit Fee</p>
                  <p className="text-xl font-bold text-teal-900">
                    {formatCurrency(service.price, service.currency || "EGP")}
                  </p>
                </div>
              </div>

              <p className="leading-relaxed text-slate-700">{service.description}</p>

              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-3">
                  <Clock className="h-5 w-5 text-teal-700" />
                  <div>
                    <p className="text-xs text-slate-500">Session Duration</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {service.durationMinutes} minutes
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-3">
                  <CheckCircle2 className="h-5 w-5 text-teal-700" />
                  <div>
                    <p className="text-xs text-slate-500">Payment Mode</p>
                    <p className="text-sm font-semibold text-slate-900">
                      Cash on Home Visit
                    </p>
                  </div>
                </div>
              </div>

              {service.serviceAreas && service.serviceAreas.length > 0 ? (
                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Covered Service Areas
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {service.serviceAreas.map((area, idx) => (
                      <span
                        key={`${area.governorate}-${area.city}-${idx}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
                      >
                        <MapPin className="h-3.5 w-3.5 text-teal-600" />
                        {area.city}, {area.governorate}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {provider ? (
            <Card>
              <CardHeader>
                <CardTitle>About the Practitioner</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-4">
                  <Avatar
                    src={provider.photoUrl}
                    name={provider.fullName}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">
                        {provider.fullName}
                      </h2>
                      <Badge tone="success">Verified Provider</Badge>
                    </div>
                    <RatingStars
                      rating={provider.ratingAvg || 0}
                      count={provider.ratingCount || 0}
                      size="md"
                    />
                    {provider.yearsOfExperience !== undefined ? (
                      <p className="text-xs text-slate-500">
                        {provider.yearsOfExperience} years of clinical experience
                      </p>
                    ) : null}
                  </div>
                </div>

                {provider.bio ? (
                  <p className="text-sm leading-relaxed text-slate-600">
                    {provider.bio}
                  </p>
                ) : null}

                {provider._id || provider.id ? (
                  <Link href={`/providers/${provider._id || provider.id}`}>
                    <Button variant="outline" size="sm">
                      View Public Provider Profile
                    </Button>
                  </Link>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="lg:col-span-5">
          <Card className="sticky top-22">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-teal-700" />
                Book This Home Visit
              </CardTitle>
              <CardDescription>
                Schedule directly with this provider or post an open request to
                compare multiple offers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {status !== "authenticated" ? (
                <div className="space-y-4">
                  <Alert variant="info" title="Sign in as a Patient to book">
                    Create or sign in to a Patient account to book this service or
                    post a custom care request.
                  </Alert>
                  <div className="flex flex-col gap-2">
                    <Link href="/login">
                      <Button className="w-full">Sign In to Book</Button>
                    </Link>
                    <Link href="/register?role=patient">
                      <Button variant="outline" className="w-full">
                        Register as Patient
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : user?.role !== "patient" ? (
                <Alert variant="warning" title="Patient Account Required">
                  You are signed in as a Provider. Switch to a Patient account to
                  book home-visit services.
                </Alert>
              ) : (
                <form onSubmit={handleBook} className="space-y-4">
                  {submitError ? <Alert variant="danger">{submitError}</Alert> : null}

                  <FormField
                    id="book-scheduledAt"
                    label="Preferred Date & Time"
                    required
                    hint="Must be at least 2 hours from now."
                    error={errors.scheduledAt}
                  >
                    <Input
                      id="book-scheduledAt"
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      hasError={Boolean(errors.scheduledAt)}
                    />
                  </FormField>

                  <AddressFields
                    value={address}
                    onChange={setAddress}
                    errors={{
                      governorate: errors["address.governorate"],
                      city: errors["address.city"],
                      street: errors["address.street"]
                    }}
                  />

                  <FormField
                    id="book-notes"
                    label="Clinical / Visit Notes"
                    hint="Optional symptoms or preparation instructions"
                  >
                    <Textarea
                      id="book-notes"
                      rows={2}
                      value={patientNotes}
                      onChange={(e) => setPatientNotes(e.target.value)}
                      placeholder="Any relevant care instructions..."
                    />
                  </FormField>

                  <Button type="submit" className="w-full" isLoading={isBooking}>
                    Confirm Booking Request
                  </Button>

                  <div className="text-center">
                    <Link
                      href="/patient/requests/new"
                      className="text-xs font-medium text-teal-700 hover:underline"
                    >
                      Or post an open request to compare multiple providers
                    </Link>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
