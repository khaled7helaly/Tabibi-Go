"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Alert } from "@/components/ui/Alert";
import { FormField } from "@/components/forms/FormField";
import { AddressFields } from "@/components/shared/AddressFields";
import { PageHeader } from "@/components/shared/PageHeader";
import { useToast } from "@/hooks/useToast";
import { extractErrorMessage } from "@/lib/utils/errors";
import {
  defaultFutureDateTimeLocal,
  formatCurrency
} from "@/lib/utils/format";
import type { Address, Profession, ServiceCatalogItem } from "@/types";
import { patientRequestsService } from "../services/patientRequests.service";
import { createPatientRequestSchema } from "../schemas/request.schemas";

export function CreateServiceRequestForm() {
  const router = useRouter();
  const { toast } = useToast();

  const [professions, setProfessions] = useState<Profession[]>([]);
  const [catalogItems, setCatalogItems] = useState<ServiceCatalogItem[]>([]);
  const [professionFilter, setProfessionFilter] = useState("");
  const [catalogId, setCatalogId] = useState("");
  const [description, setDescription] = useState("");
  const [preferredFrom, setPreferredFrom] = useState("");
  const [preferredTo, setPreferredTo] = useState("");
  const [budget, setBudget] = useState("");
  const [address, setAddress] = useState<Address>({
    governorate: "",
    city: "",
    street: "",
    buildingNumber: "",
    apartmentNumber: "",
    locationNotes: ""
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setPreferredFrom((prev) => prev || defaultFutureDateTimeLocal(4));
      }
    });
    Promise.all([
      patientRequestsService.listProfessions(),
      patientRequestsService.listCatalogServiceTypes()
    ])
      .then(([profRes, catRes]) => {
        if (!active) return;
        setProfessions(profRes.data?.professions || []);
        setCatalogItems(catRes.data || []);
      })
      .catch((err) => {
        if (active) setSubmitError(extractErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoadingOptions(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredCatalog = professionFilter
    ? catalogItems.filter((item) => {
        const pid =
          typeof item.professionId === "object"
            ? item.professionId._id
            : item.professionId;
        return pid === professionFilter;
      })
    : catalogItems;

  const selectedCatalog = catalogItems.find((c) => c._id === catalogId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const parsed = createPatientRequestSchema.safeParse({
      catalogId,
      description,
      address,
      preferredFrom,
      preferredTo: preferredTo || undefined,
      budget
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
    setIsSubmitting(true);

    try {
      const res = await patientRequestsService.createRequest({
        catalogId: parsed.data.catalogId,
        description: parsed.data.description,
        address: parsed.data.address,
        preferredTime: {
          from: new Date(parsed.data.preferredFrom).toISOString(),
          to: parsed.data.preferredTo
            ? new Date(parsed.data.preferredTo).toISOString()
            : null
        },
        budget: parsed.data.budget
      });

      toast({
        variant: "success",
        title: "Service request posted",
        description: "Providers in your area can now submit applications."
      });
      router.push(`/patient/requests/${res.data._id}`);
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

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
        title="Create Home-Care Request"
        description="Describe the care you need and receive applications with proposed times from licensed practitioners."
      />

      <Card>
        <CardHeader>
          <CardTitle>Request Details</CardTitle>
          <CardDescription>
            Complete your patient profile if you haven&apos;t yet before posting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {submitError ? <Alert variant="danger">{submitError}</Alert> : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField id="req-profession" label="Filter by Specialty">
                <Select
                  id="req-profession"
                  value={professionFilter}
                  disabled={isLoadingOptions}
                  onChange={(e) => {
                    setProfessionFilter(e.target.value);
                    setCatalogId("");
                  }}
                >
                  <option value="">All Specialties</option>
                  {professions.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="req-catalog"
                label="Service Type"
                required
                error={errors.catalogId}
              >
                <Select
                  id="req-catalog"
                  value={catalogId}
                  disabled={isLoadingOptions}
                  onChange={(e) => setCatalogId(e.target.value)}
                  hasError={Boolean(errors.catalogId)}
                >
                  <option value="">
                    {isLoadingOptions ? "Loading services..." : "Select a service type"}
                  </option>
                  {filteredCatalog.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            {selectedCatalog ? (
              <Alert variant="info" title={selectedCatalog.name}>
                <p>{selectedCatalog.description || "Home-visit clinical service."}</p>
                {selectedCatalog.priceReference?.min !== undefined &&
                selectedCatalog.priceReference?.max !== undefined ? (
                  <p className="mt-1 font-medium">
                    Typical reference range:{" "}
                    {formatCurrency(selectedCatalog.priceReference.min)} –{" "}
                    {formatCurrency(selectedCatalog.priceReference.max)}
                  </p>
                ) : null}
              </Alert>
            ) : null}

            <FormField
              id="req-description"
              label="Care Description & Patient Condition"
              required
              hint="Specify symptoms, post-op care details, or equipment needs."
              error={errors.description}
            >
              <Textarea
                id="req-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the required nursing or physical therapy support..."
                hasError={Boolean(errors.description)}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                id="req-from"
                label="Preferred Start Time"
                required
                hint="At least 2 hours from now"
                error={errors.preferredFrom}
              >
                <Input
                  id="req-from"
                  type="datetime-local"
                  value={preferredFrom}
                  onChange={(e) => setPreferredFrom(e.target.value)}
                  hasError={Boolean(errors.preferredFrom)}
                />
              </FormField>

              <FormField
                id="req-to"
                label="Preferred End Time (Optional)"
                error={errors.preferredTo}
              >
                <Input
                  id="req-to"
                  type="datetime-local"
                  value={preferredTo}
                  onChange={(e) => setPreferredTo(e.target.value)}
                  hasError={Boolean(errors.preferredTo)}
                />
              </FormField>

              <FormField
                id="req-budget"
                label="Target Budget (EGP, Optional)"
                error={errors.budget}
              >
                <Input
                  id="req-budget"
                  type="number"
                  min={1}
                  placeholder="e.g. 500"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  hasError={Boolean(errors.budget)}
                />
              </FormField>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Home-Visit Address
              </h2>
              <p className="text-xs text-slate-500">
                Only your governorate and city are shown to browsing providers. Your
                full street address is shared only after you select a provider.
              </p>
              <AddressFields
                value={address}
                onChange={setAddress}
                errors={{
                  governorate: errors["address.governorate"],
                  city: errors["address.city"],
                  street: errors["address.street"]
                }}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <Link href="/patient/requests">
                <Button variant="outline">Cancel</Button>
              </Link>
              <Button type="submit" isLoading={isSubmitting}>
                Publish Service Request
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
