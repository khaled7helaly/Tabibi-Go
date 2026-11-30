"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  FileCheck2,
  Upload,
  Trash2,
  Download,
  Send,
  ShieldCheck
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { FormField } from "@/components/forms/FormField";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { useToast } from "@/hooks/useToast";
import { formatDate } from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { DocumentRequirementItem } from "@/types";
import {
  providerDocumentsService,
  type ProviderApplicationState
} from "../services/providerDocuments.service";
import { providerApplicationDraftSchema } from "../schemas/document.schemas";

export function ProviderDocumentsView() {
  const { toast } = useToast();
  const [requirements, setRequirements] = useState<DocumentRequirementItem[]>([]);
  const [appState, setAppState] = useState<ProviderApplicationState | null>(null);
  const [licenseNumber, setLicenseNumber] = useState("");
  const [licenseExpiry, setLicenseExpiry] = useState("");
  const [appErrors, setAppErrors] = useState<Record<string, string>>({});

  const [isLoading, setIsLoading] = useState(true);
  const [uploadingType, setUploadingType] = useState<string | null>(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSubmittingApp, setIsSubmittingApp] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyLoaded = useCallback(
    (
      reqRes: PromiseSettledResult<{ data?: { requirements: DocumentRequirementItem[] } }>,
      appRes: PromiseSettledResult<{ data: ProviderApplicationState }>
    ) => {
      if (reqRes.status === "fulfilled") {
        setRequirements(reqRes.value.data?.requirements || []);
      } else {
        setError(extractErrorMessage(reqRes.reason));
      }

      if (appRes.status === "fulfilled") {
        setAppState(appRes.value.data);
        const app = appRes.value.data.application;
        setLicenseNumber(
          app.licenseNumber === "DRAFT_PENDING" ? "" : app.licenseNumber || ""
        );
        setLicenseExpiry(
          app.licenseExpiry
            ? new Date(app.licenseExpiry).toISOString().slice(0, 10)
            : ""
        );
      }
    },
    []
  );

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [reqRes, appRes] = await Promise.allSettled([
        providerDocumentsService.getRequirements(),
        providerDocumentsService.getApplication()
      ]);
      applyLoaded(reqRes, appRes);
    } finally {
      setIsLoading(false);
    }
  }, [applyLoaded]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      providerDocumentsService.getRequirements(),
      providerDocumentsService.getApplication()
    ])
      .then(([reqRes, appRes]) => {
        if (!active) return;
        applyLoaded(reqRes, appRes);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyLoaded]);

  const handleFileUpload = async (
    documentType: string,
    file: File | undefined,
    replaceDocumentId?: string | null
  ) => {
    if (!file) return;
    setUploadingType(documentType);
    try {
      await providerDocumentsService.uploadDocument(
        documentType,
        file,
        replaceDocumentId
      );
      toast({ variant: "success", title: "Document uploaded" });
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Upload failed",
        description: extractErrorMessage(err)
      });
    } finally {
      setUploadingType(null);
    }
  };

  const handleDownload = async (docId: string, fileName: string) => {
    try {
      const blob = await providerDocumentsService.downloadDocument(docId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast({
        variant: "error",
        title: "Unable to open document",
        description: extractErrorMessage(err)
      });
    }
  };

  const handleDelete = async (docId: string) => {
    try {
      await providerDocumentsService.deleteDocument(docId);
      toast({ variant: "info", title: "Document deleted" });
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Delete failed",
        description: extractErrorMessage(err)
      });
    }
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = providerApplicationDraftSchema.safeParse({
      licenseNumber,
      licenseExpiry
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setAppErrors(nextErrors);
      return;
    }

    setAppErrors({});
    setIsSavingDraft(true);
    try {
      await providerDocumentsService.saveApplicationDraft(
        parsed.data.licenseNumber,
        parsed.data.licenseExpiry
      );
      toast({ variant: "success", title: "License details saved" });
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Could not save draft",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleSubmitApplication = async () => {
    setIsSubmittingApp(true);
    try {
      await providerDocumentsService.submitApplication();
      toast({
        variant: "success",
        title: "Application submitted!",
        description: "Your credentials are now queued for admin review."
      });
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Submission blocked",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsSubmittingApp(false);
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

  const appStatus = appState?.application?.status;
  const canEditDraft = !appStatus || appStatus === "draft" || appStatus === "rejected";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents & Credential Verification"
        badge={appStatus ? <StatusBadge status={appStatus} /> : undefined}
        description="Upload Egyptian MOHP licenses, Syndicate membership, BLS certificate, and National ID for clinical approval."
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {!appState ? (
        <Alert variant="warning" title="Complete your Clinical Profile first">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Create your provider profile and choose your profession before
              submitting your verification application.
            </span>
            <Link href="/provider/profile">
              <Button size="sm">Go to Profile</Button>
            </Link>
          </div>
        </Alert>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-teal-700" />
                  Verification Application
                </CardTitle>
                <CardDescription>
                  Save your MOHP license information and ensure required documents
                  are uploaded before submitting.
                </CardDescription>
              </div>
              <StatusBadge status={appState.application.status} />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {appState.decisionReason ? (
              <Alert variant="danger" title="Review Feedback">
                {appState.decisionReason}
              </Alert>
            ) : null}

            {appState.missingItems.length > 0 ? (
              <Alert variant="warning" title="Remaining Requirements">
                Missing before submission: {appState.missingItems.join(", ")}
              </Alert>
            ) : null}

            <form
              onSubmit={handleSaveDraft}
              className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
            >
              <FormField
                id="lic-num"
                label="MOHP License Number"
                required
                error={appErrors.licenseNumber}
              >
                <Input
                  id="lic-num"
                  value={licenseNumber}
                  disabled={!canEditDraft}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="e.g. MOHP-2026-1234"
                  hasError={Boolean(appErrors.licenseNumber)}
                />
              </FormField>

              <FormField
                id="lic-exp"
                label="License Expiry Date"
                required
                error={appErrors.licenseExpiry}
              >
                <Input
                  id="lic-exp"
                  type="date"
                  value={licenseExpiry}
                  disabled={!canEditDraft}
                  onChange={(e) => setLicenseExpiry(e.target.value)}
                  hasError={Boolean(appErrors.licenseExpiry)}
                />
              </FormField>

              <div className="flex flex-wrap gap-2">
                {canEditDraft ? (
                  <Button
                    type="submit"
                    variant="outline"
                    isLoading={isSavingDraft}
                  >
                    Save Draft
                  </Button>
                ) : null}
                {appStatus === "draft" ? (
                  <Button
                    type="button"
                    isLoading={isSubmittingApp}
                    onClick={handleSubmitApplication}
                  >
                    <Send className="h-4 w-4" />
                    Submit Application
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {requirements.map((req) => (
          <Card key={req.documentType}>
            <CardContent className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-teal-700" />
                    <h3 className="text-base font-semibold text-slate-900">
                      {req.label}
                    </h3>
                    <Badge
                      tone={
                        req.category === "legal_mandatory" ? "info" : "neutral"
                      }
                    >
                      {req.category === "legal_mandatory"
                        ? "Legal Mandatory"
                        : "Platform Policy"}
                    </Badge>
                    {req.required ? (
                      <Badge tone="warning">Required</Badge>
                    ) : (
                      <Badge tone="neutral">Optional</Badge>
                    )}
                    <StatusBadge
                      status={req.status === "missing" ? "none" : req.status}
                    />
                  </div>
                  <p className="text-sm text-slate-600">{req.description}</p>
                  {req.authority ? (
                    <p className="text-xs text-slate-500">
                      Issuing Authority: {req.authority}
                    </p>
                  ) : null}
                  {req.rejectionReason ? (
                    <p className="text-xs font-medium text-rose-600">
                      Rejection Reason: {req.rejectionReason}
                    </p>
                  ) : null}
                </div>

                <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50">
                  <Upload className="h-4 w-4 text-teal-700" />
                  <span>
                    {uploadingType === req.documentType
                      ? "Uploading..."
                      : req.isUploaded && !req.allowMultiple
                        ? "Replace File"
                        : "Upload File"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="sr-only"
                    disabled={uploadingType === req.documentType}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      const replaceId =
                        !req.allowMultiple && req.documentId
                          ? req.documentId
                          : undefined;
                      void handleFileUpload(req.documentType, file, replaceId);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              {req.documents && req.documents.length > 0 ? (
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  {req.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-800">
                          {doc.originalFileName}
                        </span>
                        <StatusBadge status={doc.status} />
                        {doc.uploadedAt ? (
                          <span className="text-slate-400">
                            {formatDate(doc.uploadedAt)}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleDownload(doc.id, doc.originalFileName)
                          }
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </Button>
                        {doc.status !== "approved" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(doc.id)}
                            className="text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
