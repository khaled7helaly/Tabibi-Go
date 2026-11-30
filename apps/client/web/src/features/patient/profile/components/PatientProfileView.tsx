"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ShieldCheck, Upload, Lock } from "lucide-react";
import { EGYPT_GOVERNORATES } from "@/constants/locations";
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
import { formatDate } from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import {
  patientProfileService,
  type PatientProfileEvaluation,
  type PatientVerificationState
} from "../services/patientProfile.service";
import { patientProfileSchema } from "../schemas/profile.schemas";

export function PatientProfileView() {
  const { toast } = useToast();
  const [evaluation, setEvaluation] = useState<PatientProfileEvaluation | null>(null);
  const [verification, setVerification] = useState<PatientVerificationState | null>(null);

  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "">("");
  const [governorate, setGovernorate] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [conditionsText, setConditionsText] = useState("");
  const [allergiesText, setAllergiesText] = useState("");
  const [healthNotes, setHealthNotes] = useState("");

  const [idFile, setIdFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmittingId, setIsSubmittingId] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const applyLoadedProfile = useCallback(
    (
      data: PatientProfileEvaluation,
      verData: PatientVerificationState
    ) => {
      setEvaluation(data);
      setVerification(verData);

      const p = data.profile;
      setFullName(p.fullName || "");
      setDateOfBirth(
        p.dateOfBirth ? new Date(p.dateOfBirth).toISOString().slice(0, 10) : ""
      );
      setGender(p.gender || "");
      setGovernorate(p.location?.governorate || "");
      setCity(p.location?.city || "");
      setAddress(p.location?.address || "");
      setConditionsText((p.healthInfo?.conditions || []).join(", "));
      setAllergiesText((p.healthInfo?.allergies || []).join(", "));
      setHealthNotes(p.healthInfo?.notes || "");
    },
    []
  );

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [profRes, verRes] = await Promise.all([
        patientProfileService.getProfile(),
        patientProfileService.getVerifications()
      ]);
      applyLoadedProfile(profRes.data, verRes.data);
    } catch (err) {
      setLoadError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [applyLoadedProfile]);

  useEffect(() => {
    let active = true;
    Promise.all([
      patientProfileService.getProfile(),
      patientProfileService.getVerifications()
    ])
      .then(([profRes, verRes]) => {
        if (!active) return;
        applyLoadedProfile(profRes.data, verRes.data);
        setLoadError(null);
      })
      .catch((err) => {
        if (active) setLoadError(extractErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyLoadedProfile]);

  const isIdentityVerified = evaluation?.identityStatus === "verified";

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = patientProfileSchema.safeParse({
      fullName,
      dateOfBirth: dateOfBirth || undefined,
      gender: gender || undefined,
      governorate,
      city,
      address,
      conditionsText,
      allergiesText,
      healthNotes
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);

    try {
      const payload: Record<string, unknown> = {
        gender: parsed.data.gender,
        location: {
          governorate: parsed.data.governorate || "",
          city: parsed.data.city || "",
          address: parsed.data.address || ""
        },
        healthInfo: {
          conditions: (parsed.data.conditionsText || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          allergies: (parsed.data.allergiesText || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          notes: parsed.data.healthNotes || ""
        }
      };

      if (!isIdentityVerified) {
        payload.fullName = parsed.data.fullName;
        if (parsed.data.dateOfBirth) {
          payload.dateOfBirth = parsed.data.dateOfBirth;
        }
      }

      const res = await patientProfileService.updateProfile(payload);
      setEvaluation(res.data);
      toast({
        variant: "success",
        title: "Profile updated",
        description: "Your patient information has been saved."
      });
    } catch (err) {
      toast({
        variant: "error",
        title: "Update failed",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idFile || !selfieFile) {
      toast({
        variant: "error",
        title: "Both files required",
        description: "Upload both your National ID photo and a selfie."
      });
      return;
    }

    setIsSubmittingId(true);
    try {
      const [idUpload, selfieUpload] = await Promise.all([
        patientProfileService.uploadFile(idFile),
        patientProfileService.uploadFile(selfieFile)
      ]);

      await patientProfileService.submitVerification({
        idDocumentUrl: idUpload.data.fileUrl,
        selfieUrl: selfieUpload.data.fileUrl
      });

      toast({
        variant: "success",
        title: "Identity verification submitted",
        description: "An administrator will review your ID documents."
      });
      setIdFile(null);
      setSelfieFile(null);
      await loadAll();
    } catch (err) {
      toast({
        variant: "error",
        title: "Verification submission failed",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsSubmittingId(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (loadError) {
    return <Alert variant="danger">{loadError}</Alert>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patient Profile & Health Info"
        badge={<StatusBadge status={evaluation?.identityStatus || "none"} />}
        description="Manage your contact location, medical background, and identity verification."
      />

      {evaluation ? (
        <Card>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-slate-900">
                Profile Completeness: {evaluation.completeness}%
              </span>
              <span className="text-xs text-slate-600">
                Booking Eligible:{" "}
                <strong>{evaluation.bookingEligible ? "Yes" : "Pending Requirements"}</strong>
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-600 transition-all"
                style={{ width: `${evaluation.completeness}%` }}
              />
            </div>
            {evaluation.missingFields.length > 0 ? (
              <p className="text-xs text-amber-700">
                Missing profile fields: {evaluation.missingFields.join(", ")}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Personal &amp; Medical Details</CardTitle>
            <CardDescription>
              Shared securely with confirmed providers during home visits.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {isIdentityVerified ? (
                <Alert variant="info" title="Verified Identity Lock">
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-3.5 w-3.5" />
                    Full name and date of birth are locked after identity verification.
                  </span>
                </Alert>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField id="p-name" label="Full Name" required error={errors.fullName}>
                  <Input
                    id="p-name"
                    value={fullName}
                    disabled={isIdentityVerified}
                    onChange={(e) => setFullName(e.target.value)}
                    hasError={Boolean(errors.fullName)}
                  />
                </FormField>

                <FormField
                  id="p-dob"
                  label="Date of Birth"
                  hint="Must be 16 or older"
                  error={errors.dateOfBirth}
                >
                  <Input
                    id="p-dob"
                    type="date"
                    value={dateOfBirth}
                    disabled={isIdentityVerified}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    hasError={Boolean(errors.dateOfBirth)}
                  />
                </FormField>

                <FormField id="p-gender" label="Gender">
                  <Select
                    id="p-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as "male" | "female" | "")}
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </Select>
                </FormField>

                <FormField id="p-gov" label="Governorate">
                  <Select
                    id="p-gov"
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value)}
                  >
                    <option value="">Select governorate</option>
                    {EGYPT_GOVERNORATES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <FormField id="p-city" label="City">
                  <Input
                    id="p-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Maadi"
                  />
                </FormField>

                <FormField id="p-address" label="Default Street Address">
                  <Input
                    id="p-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street & building"
                  />
                </FormField>
              </div>

              <FormField
                id="p-conditions"
                label="Chronic Conditions"
                hint="Comma-separated (e.g. Diabetes, Hypertension)"
              >
                <Input
                  id="p-conditions"
                  value={conditionsText}
                  onChange={(e) => setConditionsText(e.target.value)}
                  placeholder="None or comma-separated list"
                />
              </FormField>

              <FormField
                id="p-allergies"
                label="Allergies"
                hint="Comma-separated (e.g. Penicillin, Latex)"
              >
                <Input
                  id="p-allergies"
                  value={allergiesText}
                  onChange={(e) => setAllergiesText(e.target.value)}
                  placeholder="None or comma-separated list"
                />
              </FormField>

              <FormField id="p-notes" label="Additional Health Notes">
                <Textarea
                  id="p-notes"
                  rows={3}
                  value={healthNotes}
                  onChange={(e) => setHealthNotes(e.target.value)}
                  placeholder="Mobility notes or special considerations..."
                />
              </FormField>

              <Button type="submit" isLoading={isSaving}>
                Save Patient Profile
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-teal-700" />
              Identity Verification
            </CardTitle>
            <CardDescription>
              Verify your Egyptian National ID for home-visit safety.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
              <span className="text-sm font-medium text-slate-700">
                Verification Status
              </span>
              <StatusBadge status={verification?.currentStatus || "none"} />
            </div>

            {verification?.currentStatus !== "verified" &&
            verification?.currentStatus !== "pending" ? (
              <form onSubmit={handleSubmitVerification} className="space-y-4">
                <FormField
                  id="id-doc-file"
                  label="National ID Photo (JPG, PNG, WebP, PDF)"
                  required
                >
                  <Input
                    id="id-doc-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                  />
                </FormField>

                <FormField
                  id="selfie-file"
                  label="Clear Selfie Holding ID (JPG, PNG, WebP)"
                  required
                >
                  <Input
                    id="selfie-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setSelfieFile(e.target.files?.[0] || null)}
                  />
                </FormField>

                <Button
                  type="submit"
                  className="w-full"
                  isLoading={isSubmittingId}
                >
                  <Upload className="h-4 w-4" />
                  Submit Identity Verification
                </Button>
              </form>
            ) : null}

            {verification?.submissions && verification.submissions.length > 0 ? (
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-600 uppercase">
                  Submission History
                </p>
                {verification.submissions.map((sub) => (
                  <div
                    key={sub._id}
                    className="rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <StatusBadge status={sub.status} />
                      <span className="text-slate-500">
                        {formatDate(sub.submittedAt)}
                      </span>
                    </div>
                    {sub.rejectionReason ? (
                      <p className="mt-1.5 text-rose-600">
                        Reason: {sub.rejectionReason}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
