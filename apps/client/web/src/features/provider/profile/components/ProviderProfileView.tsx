"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Upload, ShieldCheck } from "lucide-react";
import { EGYPT_GOVERNORATES } from "@/constants/locations";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { FormField } from "@/components/forms/FormField";
import { PageHeader } from "@/components/shared/PageHeader";
import { useToast } from "@/hooks/useToast";
import { extractErrorMessage } from "@/lib/utils/errors";
import type {
  Profession,
  ProviderEducation,
  ProviderProfile,
  ServiceArea
} from "@/types";
import { providerProfileService } from "../services/providerProfile.service";
import { providerProfileSchema } from "../schemas/profile.schemas";

export function ProviderProfileView() {
  const { toast } = useToast();
  const [existingProfile, setExistingProfile] = useState<ProviderProfile | null>(
    null
  );
  const [professions, setProfessions] = useState<Profession[]>([]);

  const [fullName, setFullName] = useState("");
  const [professionId, setProfessionId] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [yearsOfExperience, setYearsOfExperience] = useState("0");
  const [bio, setBio] = useState("");
  const [serviceArea, setServiceArea] = useState<ServiceArea[]>([]);
  const [education, setEducation] = useState<ProviderEducation[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const applyProfile = useCallback(
    (profList: Profession[], profile: ProviderProfile | null) => {
      setProfessions(profList);
      setExistingProfile(profile);

      if (profile) {
        setFullName(profile.fullName || "");
        const pid =
          typeof profile.professionId === "object" &&
          profile.professionId !== null
            ? profile.professionId._id
            : profile.professionId || "";
        setProfessionId(pid);
        setPhotoUrl(profile.photoUrl || null);
        setYearsOfExperience(String(profile.yearsOfExperience ?? 0));
        setBio(profile.bio || "");
        setServiceArea(profile.serviceArea || []);
        setEducation(profile.education || []);
      }
    },
    []
  );

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [profListRes, profile] = await Promise.all([
        providerProfileService.listProfessions(),
        providerProfileService.getProfileSafe()
      ]);
      applyProfile(profListRes.data?.professions || [], profile);
    } catch (err) {
      setLoadError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [applyProfile]);

  useEffect(() => {
    let active = true;
    Promise.all([
      providerProfileService.listProfessions(),
      providerProfileService.getProfileSafe()
    ])
      .then(([profListRes, profile]) => {
        if (!active) return;
        applyProfile(profListRes.data?.professions || [], profile);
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
  }, [applyProfile]);

  const handlePhotoChange = async (file?: File) => {
    if (!file) return;
    setIsUploadingPhoto(true);
    try {
      const res = await providerProfileService.uploadPhoto(file);
      setPhotoUrl(res.data.fileUrl);
      toast({ variant: "success", title: "Photo uploaded. Save profile to apply." });
    } catch (err) {
      toast({
        variant: "error",
        title: "Photo upload failed",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = providerProfileSchema.safeParse({
      fullName,
      professionId,
      yearsOfExperience,
      bio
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

    const cleanAreas = serviceArea.filter((a) => a.governorate && a.city.trim());
    const cleanEdu = education.filter((ed) => ed.degree.trim() && ed.institution.trim());

    try {
      const payload = {
        fullName: parsed.data.fullName,
        professionId: parsed.data.professionId,
        yearsOfExperience: parsed.data.yearsOfExperience,
        bio: parsed.data.bio || "",
        photoUrl,
        serviceArea: cleanAreas,
        education: cleanEdu
      };

      if (!existingProfile) {
        const res = await providerProfileService.createOrUpsertProfile(payload);
        setExistingProfile(res.data.profile);
        if (photoUrl) {
          await providerProfileService.updateProfile({ photoUrl });
        }
      } else {
        const res = await providerProfileService.updateProfile(payload);
        setExistingProfile(res.data);
      }

      toast({
        variant: "success",
        title: "Clinical profile saved",
        description: "Your practitioner profile is up to date."
      });
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Failed to save profile",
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
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Provider Clinical Profile"
        badge={
          existingProfile?.isApproved ? (
            <Badge tone="success">
              <ShieldCheck className="h-3.5 w-3.5" />
              Approved Practitioner
            </Badge>
          ) : (
            <Badge tone="warning">Pending Verification</Badge>
          )
        }
        description="Complete your professional details, service areas, and clinical bio."
      />

      {loadError ? <Alert variant="danger">{loadError}</Alert> : null}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Practitioner Identity</CardTitle>
            <CardDescription>
              Displayed to patients on your public profile and service offers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center gap-5">
              <Avatar src={photoUrl} name={fullName || "Provider"} size="xl" />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50">
                <Upload className="h-4 w-4 text-teal-700" />
                <span>{isUploadingPhoto ? "Uploading..." : "Upload Profile Photo"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={isUploadingPhoto}
                  onChange={(e) => {
                    void handlePhotoChange(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                id="prov-name"
                label="Full Name"
                required
                error={errors.fullName}
              >
                <Input
                  id="prov-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. / Nurse Full Name"
                  hasError={Boolean(errors.fullName)}
                />
              </FormField>

              <FormField
                id="prov-profession"
                label="Profession"
                required
                hint="Locked once you receive bookings"
                error={errors.professionId}
              >
                <Select
                  id="prov-profession"
                  value={professionId}
                  onChange={(e) => setProfessionId(e.target.value)}
                  hasError={Boolean(errors.professionId)}
                >
                  <option value="">Select profession</option>
                  {professions.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="prov-exp"
                label="Years of Experience"
                required
                error={errors.yearsOfExperience}
              >
                <Input
                  id="prov-exp"
                  type="number"
                  min={0}
                  max={70}
                  value={yearsOfExperience}
                  onChange={(e) => setYearsOfExperience(e.target.value)}
                  hasError={Boolean(errors.yearsOfExperience)}
                />
              </FormField>
            </div>

            <FormField id="prov-bio" label="Clinical Bio & Specialties" error={errors.bio}>
              <Textarea
                id="prov-bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your hospital background, clinical specialties, and home-visit approach..."
              />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Service Coverage Areas</CardTitle>
              <CardDescription>
                Open patient requests are filtered to your covered governorates.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setServiceArea((prev) => [...prev, { governorate: "Cairo", city: "" }])
              }
            >
              <Plus className="h-4 w-4" />
              Add Area
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {serviceArea.length === 0 ? (
              <p className="text-sm text-slate-500">
                No areas added yet. Add governorates and cities you serve.
              </p>
            ) : (
              serviceArea.map((area, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <Select
                    aria-label="Governorate"
                    value={area.governorate}
                    onChange={(e) =>
                      setServiceArea((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, governorate: e.target.value } : a
                        )
                      )
                    }
                    className="sm:col-span-5"
                  >
                    <option value="">Select governorate</option>
                    {EGYPT_GOVERNORATES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </Select>
                  <Input
                    aria-label="City"
                    placeholder="City / District (e.g. Maadi)"
                    value={area.city}
                    onChange={(e) =>
                      setServiceArea((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, city: e.target.value } : a
                        )
                      )
                    }
                    className="sm:col-span-6"
                  />
                  <button
                    type="button"
                    aria-label="Remove area"
                    onClick={() =>
                      setServiceArea((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="flex items-center justify-center rounded-lg p-2 text-rose-600 hover:bg-rose-50 sm:col-span-1 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Education History</CardTitle>
              <CardDescription>Degrees and clinical qualifications</CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setEducation((prev) => [
                  ...prev,
                  { degree: "", institution: "", graduationYear: undefined }
                ])
              }
            >
              <Plus className="h-4 w-4" />
              Add Education
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {education.length === 0 ? (
              <p className="text-sm text-slate-500">
                Add your nursing or physical therapy degree information.
              </p>
            ) : (
              education.map((edu, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <Input
                    placeholder="Degree (e.g. B.Sc. Nursing)"
                    value={edu.degree}
                    onChange={(e) =>
                      setEducation((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, degree: e.target.value } : item
                        )
                      )
                    }
                    className="sm:col-span-5"
                  />
                  <Input
                    placeholder="University / Institute"
                    value={edu.institution}
                    onChange={(e) =>
                      setEducation((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, institution: e.target.value } : item
                        )
                      )
                    }
                    className="sm:col-span-4"
                  />
                  <Input
                    type="number"
                    placeholder="Year"
                    value={edu.graduationYear ?? ""}
                    onChange={(e) =>
                      setEducation((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                graduationYear: e.target.value
                                  ? Number(e.target.value)
                                  : undefined
                              }
                            : item
                        )
                      )
                    }
                    className="sm:col-span-2"
                  />
                  <button
                    type="button"
                    aria-label="Remove education"
                    onClick={() =>
                      setEducation((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="flex items-center justify-center rounded-lg p-2 text-rose-600 hover:bg-rose-50 sm:col-span-1 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Button type="submit" isLoading={isSaving}>
          Save Clinical Profile
        </Button>
      </form>
    </div>
  );
}
