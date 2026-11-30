"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Inbox, Clock, MapPin, ArrowRight, Undo2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Tabs } from "@/components/ui/Tabs";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Pagination } from "@/components/shared/Pagination";
import { PageHeader } from "@/components/shared/PageHeader";
import { usePagination } from "@/hooks/usePagination";
import { useToast } from "@/hooks/useToast";
import { formatCurrency, formatDateTime } from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { PatientRequestItem, ServiceCatalogItem } from "@/types";
import { useProviderApplications } from "../hooks/useProviderApplications";
import { providerApplicationsService } from "../services/providerApplications.service";

export function ProviderApplicationsView() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"requests" | "offers">("requests");
  const { page, setPage, resetPage } = usePagination(1);
  const { requests, offers, pagination, isLoading, error, reload } =
    useProviderApplications(activeTab, page);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);

  const handleWithdraw = async (offerId: string) => {
    setWithdrawingId(offerId);
    try {
      await providerApplicationsService.withdrawOffer(offerId);
      toast({ variant: "info", title: "Offer withdrawn" });
      await reload();
    } catch (err) {
      toast({
        variant: "error",
        title: "Unable to withdraw offer",
        description: extractErrorMessage(err)
      });
    } finally {
      setWithdrawingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Available Requests & Applications"
        description="Browse open patient service requests in your service area and track your submitted proposals."
      />

      <Tabs
        options={[
          { value: "requests", label: "Open Patient Requests" },
          { value: "offers", label: "My Submitted Applications" }
        ]}
        value={activeTab}
        onChange={(next) => {
          setActiveTab(next);
          resetPage();
        }}
      />

      {error ? (
        <Alert variant="warning">
          {error}
          {error.toLowerCase().includes("approved") ? (
            <div className="mt-2">
              <Link href="/provider/documents" className="font-semibold underline">
                Complete your onboarding documents &amp; verification &rarr;
              </Link>
            </div>
          ) : null}
        </Alert>
      ) : null}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : activeTab === "requests" ? (
        requests.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-6 w-6" />}
            title="No open requests right now"
            description="New home healthcare requests matching your service areas will appear here."
          />
        ) : (
          <div className="space-y-4">
            {requests.map((req) => {
              const catalog =
                typeof req.catalogId === "object" && req.catalogId !== null
                  ? (req.catalogId as ServiceCatalogItem)
                  : null;

              return (
                <Card key={req._id} className="transition-shadow hover:shadow-sm">
                  <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={req.status} />
                        <h2 className="text-base font-semibold text-slate-900">
                          {catalog?.name || "Patient Service Request"}
                        </h2>
                        {req.budget ? (
                          <span className="rounded-lg bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-800">
                            Budget: {formatCurrency(req.budget)}
                          </span>
                        ) : null}
                      </div>

                      <p className="text-sm text-slate-600 line-clamp-2">
                        {req.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-teal-600" />
                          Preferred: {formatDateTime(req.preferredTime?.from)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-teal-600" />
                          {req.address?.city}, {req.address?.governorate}
                        </span>
                      </div>
                    </div>

                    <Link href={`/provider/applications/${req._id}`}>
                      <Button size="sm">
                        Review &amp; Apply
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        )
      ) : offers.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" />}
          title="No submitted offers yet"
          description="Apply to an open patient service request to submit your proposed visit time and fee."
        />
      ) : (
        <div className="space-y-4">
          {offers.map((offer) => {
            const req =
              typeof offer.requestId === "object" && offer.requestId !== null
                ? (offer.requestId as PatientRequestItem)
                : null;
            const cat =
              req && typeof req.catalogId === "object" && req.catalogId !== null
                ? (req.catalogId as ServiceCatalogItem)
                : null;

            return (
              <Card key={offer._id}>
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={offer.status} />
                      <h2 className="text-base font-semibold text-slate-900">
                        {cat?.name || "Care Request Application"}
                      </h2>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                        {formatCurrency(offer.price)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">
                      Proposed Time: <strong>{formatDateTime(offer.availableAt)}</strong> •{" "}
                      {offer.durationMinutes} mins
                    </p>
                    {offer.message ? (
                      <p className="text-sm text-slate-600">&ldquo;{offer.message}&rdquo;</p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {offer.status === "sent" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={withdrawingId === offer._id}
                        onClick={() => handleWithdraw(offer._id)}
                      >
                        <Undo2 className="h-4 w-4" />
                        Withdraw
                      </Button>
                    ) : null}
                    {req?._id ? (
                      <Link href={`/provider/applications/${req._id}`}>
                        <Button size="sm" variant="secondary">
                          View Request
                        </Button>
                      </Link>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
