"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BriefcaseMedical, Eye, EyeOff, Pencil, PlusCircle } from "lucide-react";
import { SERVICE_DURATION_OPTIONS } from "@/constants/locations";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Alert } from "@/components/ui/Alert";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField } from "@/components/forms/FormField";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { useToast } from "@/hooks/useToast";
import { formatCurrency } from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { ServiceCatalogItem, ServiceItem } from "@/types";
import {
  providerServicesService,
  type CatalogAccessOption
} from "../services/providerServices.service";
import { editProviderServiceSchema } from "../schemas/service.schemas";

export function ProviderServicesView() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"services" | "catalog">("services");
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [catalogOptions, setCatalogOptions] = useState<CatalogAccessOption[]>([]);
  const [selectedCatalogIds, setSelectedCatalogIds] = useState<string[]>([]);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [editDesc, setEditDesc] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDuration, setEditDuration] = useState("60");
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});

  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [srvRes, catRes] = await Promise.all([
        providerServicesService.listMyServices(),
        providerServicesService.listAvailableCatalog()
      ]);
      setServices(srvRes.data || []);
      setCatalogOptions(catRes.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      providerServicesService.listMyServices(),
      providerServicesService.listAvailableCatalog()
    ])
      .then(([srvRes, catRes]) => {
        if (!active) return;
        setServices(srvRes.data || []);
        setCatalogOptions(catRes.data || []);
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
  }, []);

  const openEditor = (service: ServiceItem) => {
    setEditingService(service);
    setEditDesc(service.description || "");
    setEditPrice(String(service.price || ""));
    setEditDuration(String(service.durationMinutes || 60));
    setEditErrors({});
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;

    const parsed = editProviderServiceSchema.safeParse({
      description: editDesc,
      price: editPrice,
      durationMinutes: editDuration
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setEditErrors(nextErrors);
      return;
    }

    setIsMutating(true);
    try {
      await providerServicesService.editService(editingService._id, parsed.data);
      toast({ variant: "success", title: "Service updated" });
      setEditingService(null);
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Update failed",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsMutating(false);
    }
  };

  const handleTogglePublish = async (service: ServiceItem) => {
    setIsMutating(true);
    try {
      if (service.publicationStatus === "published") {
        await providerServicesService.unpublishService(service._id);
        toast({ variant: "info", title: "Service hidden from public browse" });
      } else {
        await providerServicesService.publishService(service._id);
        toast({ variant: "success", title: "Service published!" });
      }
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Publication update failed",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsMutating(false);
    }
  };

  const toggleCatalogSelection = (id: string) => {
    setSelectedCatalogIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleRequestAccess = async () => {
    if (selectedCatalogIds.length === 0) return;
    setIsMutating(true);
    try {
      await providerServicesService.requestAccess(selectedCatalogIds);
      toast({
        variant: "success",
        title: "Service access requested",
        description:
          "Your request has been submitted for clinical assessment & approval."
      });
      setSelectedCatalogIds([]);
      await load();
    } catch (err) {
      toast({
        variant: "error",
        title: "Request failed",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsMutating(false);
    }
  };

  const editingCatalog =
    editingService &&
    typeof editingService.catalogId === "object" &&
    editingService.catalogId !== null
      ? (editingService.catalogId as ServiceCatalogItem)
      : null;

  const durationChoices =
    editingCatalog?.durationOptions && editingCatalog.durationOptions.length > 0
      ? editingCatalog.durationOptions
      : [...SERVICE_DURATION_OPTIONS];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Provider Services"
        description="Configure your approved clinical services and request access to additional catalog items."
      />

      <Tabs
        options={[
          { value: "services", label: "My Services", count: services.length },
          {
            value: "catalog",
            label: "Catalog Service Access",
            count: catalogOptions.length
          }
        ]}
        value={activeTab}
        onChange={setActiveTab}
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : activeTab === "services" ? (
        services.length === 0 ? (
          <EmptyState
            icon={<BriefcaseMedical className="h-6 w-6" />}
            title="No approved service cards yet"
            description="Request access to catalog services matching your profession. Once approved by administration, configure and publish them here."
            action={
              <Button onClick={() => setActiveTab("catalog")}>
                Request Catalog Service Access
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {services.map((service) => {
              const cat =
                typeof service.catalogId === "object" &&
                service.catalogId !== null
                  ? (service.catalogId as ServiceCatalogItem)
                  : null;

              return (
                <Card key={service._id}>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle>{service.title || cat?.name}</CardTitle>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={service.publicationStatus} />
                        <StatusBadge status={service.moderationStatus} />
                      </div>
                    </div>
                    <CardDescription>
                      {formatCurrency(service.price, service.currency || "EGP")} •{" "}
                      {service.durationMinutes} minutes
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-slate-600">{service.description}</p>

                    {service.rejectionReason ? (
                      <Alert variant="danger" title="Rejection Note">
                        {service.rejectionReason}
                      </Alert>
                    ) : null}

                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditor(service)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit Details
                      </Button>
                      <Button
                        variant={
                          service.publicationStatus === "published"
                            ? "ghost"
                            : "primary"
                        }
                        size="sm"
                        isLoading={isMutating}
                        onClick={() => handleTogglePublish(service)}
                      >
                        {service.publicationStatus === "published" ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Hide Service
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Publish Service
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {selectedCatalogIds.length > 0 ? (
            <div className="flex items-center justify-between rounded-2xl border border-teal-200 bg-teal-50 px-5 py-3">
              <span className="text-sm font-medium text-teal-900">
                {selectedCatalogIds.length} service item
                {selectedCatalogIds.length === 1 ? "" : "s"} selected
              </span>
              <Button
                size="sm"
                isLoading={isMutating}
                onClick={handleRequestAccess}
              >
                <PlusCircle className="h-4 w-4" />
                Submit Access Request
              </Button>
            </div>
          ) : null}

          {catalogOptions.length === 0 ? (
            <EmptyState
              title="No catalog services available"
              description="Complete your provider profile with a profession to view catalog service types."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {catalogOptions.map((item) => {
                const canRequest =
                  item.accessStatus === "not_requested" ||
                  item.accessStatus === "rejected" ||
                  item.accessStatus === "revoked";
                const checked = selectedCatalogIds.includes(item.catalogId);

                return (
                  <Card
                    key={item.catalogId}
                    className={
                      checked ? "border-teal-600 ring-2 ring-teal-100" : undefined
                    }
                  >
                    <CardContent className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {item.name}
                          </h3>
                          {item.priceReference?.max ? (
                            <p className="text-xs text-slate-500">
                              Price range:{" "}
                              {formatCurrency(item.priceReference.min || 0)} –{" "}
                              {formatCurrency(item.priceReference.max)}
                            </p>
                          ) : null}
                        </div>
                        <StatusBadge status={item.accessStatus} />
                      </div>

                      {item.description ? (
                        <p className="text-sm text-slate-600">{item.description}</p>
                      ) : null}

                      {item.decisionReason ? (
                        <p className="text-xs text-rose-600">
                          Note: {item.decisionReason}
                        </p>
                      ) : null}

                      {canRequest ? (
                        <Button
                          variant={checked ? "primary" : "outline"}
                          size="sm"
                          onClick={() => toggleCatalogSelection(item.catalogId)}
                        >
                          {checked ? "Selected for Request" : "Select to Request"}
                        </Button>
                      ) : null}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      <Modal
        open={Boolean(editingService)}
        onClose={() => setEditingService(null)}
        title={`Edit Service — ${editingService?.title || ""}`}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="srv-price"
              label="Visit Fee (EGP)"
              required
              hint={
                editingCatalog?.priceReference?.max
                  ? `Max allowed: ${formatCurrency(editingCatalog.priceReference.max)}`
                  : undefined
              }
              error={editErrors.price}
            >
              <Input
                id="srv-price"
                type="number"
                min={1}
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                hasError={Boolean(editErrors.price)}
              />
            </FormField>

            <FormField
              id="srv-duration"
              label="Duration"
              required
              error={editErrors.durationMinutes}
            >
              <Select
                id="srv-duration"
                value={editDuration}
                onChange={(e) => setEditDuration(e.target.value)}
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
            id="srv-desc"
            label="Service Description"
            required
            error={editErrors.description}
          >
            <Textarea
              id="srv-desc"
              rows={4}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              hasError={Boolean(editErrors.description)}
            />
          </FormField>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditingService(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isMutating}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
