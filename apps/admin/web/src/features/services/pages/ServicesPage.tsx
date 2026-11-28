/**
 * src/features/services/pages/ServicesPage.tsx
 * ------------------------------------------------------------------
 * Main Services page with tabs for Catalog, Cards, and Accesses.
 */

'use client';

import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import {
  X,
  Plus,
  Trash2,
  FileText,
  Briefcase,
  ClipboardList,
  UserCheck,
  Clock,
  Wallet,
  ListChecks,
  type LucideIcon,
} from 'lucide-react';

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { ServiceCatalogTable } from '../components/ServiceCatalogTable';
import { ServiceCardsTable } from '../components/ServiceCardsTable';
import { ServiceAccessesTable } from '../components/ServiceAccessesTable';
import { ServiceAccessDetail } from '../components/ServiceAccessDetail';
import { ServiceCatalogDetail } from '../components/ServiceCatalogDetail';
import {
  useCatalogList,
  useServiceCardsList,
  useServiceAccessesList,
  useCatalogActions,
  useServiceAccessActions,
  useServiceAccessDetail,
  type ServiceCatalogItem,
  type ServiceAccessListItem,
} from '../hooks/useServices';
import { useProfessions } from '@/features/professions/hooks/useProfessions';
import type {
  ServiceCatalogCreateRequest,
  ServiceCatalogEligibility,
  ServiceCatalogDurationOption,
  ServiceCatalogPriceReference,
  ServiceCatalogPracticalChecklistItem,
  ServiceCatalogRequirements,
} from '../types';

export function ServicesPage() {
  const [activeTab, setActiveTab] = useState<'catalog' | 'cards' | 'accesses'>('catalog');
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<ServiceCatalogItem | null>(null);
  const [catalogDetailOpen, setCatalogDetailOpen] = useState(false);
  const [selectedAccessId, setSelectedAccessId] = useState<string | null>(null);
  const [accessDetailOpen, setAccessDetailOpen] = useState(false);
  const [catalogFormOpen, setCatalogFormOpen] = useState(false);
  const [editingCatalog, setEditingCatalog] = useState<ServiceCatalogItem | null>(null);

  // Catalog hooks
  const catalogList = useCatalogList();
  const catalogActions = useCatalogActions();

  // Cards hooks
  const cardsList = useServiceCardsList();

  // Accesses hooks
  const accessesList = useServiceAccessesList();
  const accessActions = useServiceAccessActions();
  const accessDetail = useServiceAccessDetail(accessDetailOpen ? selectedAccessId : null);

  const handleCatalogCreate = useCallback(async (data: ServiceCatalogCreateRequest) => {
    const result = await catalogActions.createCatalogItem(data);
    if (result.success) {
      setCatalogFormOpen(false);
      // The list will auto-refresh via RTK Query invalidation
    }
    return result;
  }, [catalogActions]);

  const handleCatalogUpdate = useCallback(async (data: ServiceCatalogCreateRequest) => {
    if (!editingCatalog) return { success: false, error: 'No item to edit' };
    const result = await catalogActions.updateCatalogItem(editingCatalog.id, data);
    if (result.success) {
      setCatalogFormOpen(false);
      setEditingCatalog(null);
    }
    return result;
  }, [catalogActions, editingCatalog]);

  const handleCatalogEdit = useCallback((item: ServiceCatalogItem) => {
    setEditingCatalog(item);
    setCatalogFormOpen(true);
  }, []);

  const handleAccessRowClick = useCallback((access: ServiceAccessListItem) => {
    setSelectedAccessId(access.id);
    setAccessDetailOpen(true);
  }, []);

  const handleCatalogRowClick = useCallback((item: ServiceCatalogItem) => {
    setSelectedCatalogItem(item);
    setCatalogDetailOpen(true);
  }, []);

  const handleAccessApprove = useCallback(async (id: string) => {
    const result = await accessActions.approveAccess(id);
    if (result.success) {
      toast.success('Access request approved');
    } else {
      toast.error(result.error ?? 'Failed to approve access request');
    }
    return result;
  }, [accessActions]);

  const handleAccessReject = useCallback(async (id: string, reason: string) => {
    const result = await accessActions.rejectAccess(id, reason);
    if (result.success) {
      toast.success('Access request rejected');
    } else {
      toast.error(result.error ?? 'Failed to reject access request');
    }
    return result;
  }, [accessActions]);

  const handleAccessRevoke = useCallback(async (id: string, reason: string, password: string) => {
    const result = await accessActions.revokeAccess(id, reason, password);
    if (result.success) {
      toast.success('Service access revoked');
    } else {
      toast.error(result.error ?? 'Failed to revoke service access');
    }
    return result;
  }, [accessActions]);

  const handleScheduleExam = useCallback(async (accessId: string, data: { examType: 'online' | 'offline'; scheduledAt: string; meetingUrl?: string; location?: string; description?: string }) => {
    const result = await accessActions.scheduleExam(accessId, data);
    if (result.success) {
      toast.success('Practical exam scheduled');
    } else {
      toast.error(result.error ?? 'Failed to schedule exam');
    }
    return result;
  }, [accessActions]);

  const handleUpdateExam = useCallback(async (accessId: string, examId: string, data: Parameters<typeof accessActions.updateExam>[2]) => {
    return await accessActions.updateExam(accessId, examId, data);
  }, [accessActions]);

  const handleCompleteExam = useCallback(async (accessId: string, examId: string, data: Parameters<typeof accessActions.completeExam>[2]) => {
    return await accessActions.completeExam(accessId, examId, data);
  }, [accessActions]);

  const handleCancelExam = useCallback(async (accessId: string, examId: string) => {
    return await accessActions.cancelExam(accessId, examId);
  }, [accessActions]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Services</h1>
          <p className="text-muted-foreground mt-1">
            Manage service catalog, monitor provider service cards, and review access requests.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as 'catalog' | 'cards' | 'accesses')}
        className="space-y-6"
      >
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="catalog">Service Catalog</TabsTrigger>
          <TabsTrigger value="cards">Service Cards</TabsTrigger>
          <TabsTrigger value="accesses">Access Requests</TabsTrigger>
        </TabsList>

        {/* Catalog Tab */}
        <TabsContent value="catalog">
          <ServiceCatalogTable
            items={catalogList.items}
            currentPage={catalogList.currentPage}
            total={catalogList.total}
            onPageChange={catalogList.handlePageChange}
            onFilterChange={catalogList.handleFilterChange}
            initialFilters={catalogList.currentFilters}
            isLoading={catalogList.isLoading}
            onCreate={() => { setEditingCatalog(null); setCatalogFormOpen(true); }}
            onEdit={handleCatalogEdit}
            onActivate={catalogActions.activateCatalogItem}
            onDeactivate={catalogActions.deactivateCatalogItem}
            onRowClick={handleCatalogRowClick}
          />
        </TabsContent>

        {/* Cards Tab */}
        <TabsContent value="cards">
          <ServiceCardsTable
            cards={cardsList.cards}
            currentPage={cardsList.currentPage}
            total={cardsList.total}
            onPageChange={cardsList.handlePageChange}
            onFilterChange={cardsList.handleFilterChange}
            initialFilters={cardsList.currentFilters}
            isLoading={cardsList.isLoading}
          />
        </TabsContent>

        {/* Accesses Tab */}
        <TabsContent value="accesses">
          <ServiceAccessesTable
            accesses={accessesList.accesses}
            currentPage={accessesList.currentPage}
            total={accessesList.total}
            onPageChange={accessesList.handlePageChange}
            onFilterChange={accessesList.handleFilterChange}
            initialFilters={accessesList.currentFilters}
            isLoading={accessesList.isLoading}
            onRowClick={handleAccessRowClick}
            onApprove={handleAccessApprove}
            onReject={handleAccessReject}
            onRevoke={handleAccessRevoke}
            onScheduleExam={handleScheduleExam}
          />
        </TabsContent>
      </Tabs>

      {/* Catalog Detail Dialog */}
      {catalogDetailOpen && selectedCatalogItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-background rounded-lg border shadow-lg">
            <ServiceCatalogDetail
              item={selectedCatalogItem}
              onClose={() => { setCatalogDetailOpen(false); setSelectedCatalogItem(null); }}
              onEdit={handleCatalogEdit}
              onActivate={catalogActions.activateCatalogItem}
              onDeactivate={catalogActions.deactivateCatalogItem}
            />
          </div>
        </div>
      )}

      {/* Access Detail Dialog */}
      {accessDetailOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-background rounded-lg border shadow-lg">
            {accessDetail.isLoading ? (
              <div className="flex items-center justify-center h-64 text-muted-foreground">Loading access details…</div>
            ) : accessDetail.access ? (
              <ServiceAccessDetail
                access={accessDetail.access}
                onClose={() => { setAccessDetailOpen(false); setSelectedAccessId(null); }}
                onApprove={handleAccessApprove}
                onReject={handleAccessReject}
                onRevoke={handleAccessRevoke}
                onScheduleExam={handleScheduleExam}
                onUpdateExam={handleUpdateExam}
                onCompleteExam={handleCompleteExam}
                onCancelExam={handleCancelExam}
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">Access request not found.</div>
            )}
          </div>
        </div>
      )}

      {/* Catalog Create/Edit Dialog */}
      {catalogFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 sm:p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingCatalog ? 'Edit service catalog item' : 'Create service catalog item'}
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
          >
            <ServiceCatalogForm
              key={editingCatalog?.id ?? 'new'}
              initialData={editingCatalog}
              onSubmit={editingCatalog ? handleCatalogUpdate : handleCatalogCreate}
              onClose={() => { setCatalogFormOpen(false); setEditingCatalog(null); }}
              isLoading={false}
            />
          </div>
        </div>
      )}
    </div>
  );
}

interface CatalogFormState {
  code: string;
  nameEn: string;
  nameAr: string;
  requiresPracticalExam: boolean;
  professionIds: string[];
  requirements: ServiceCatalogRequirements;
  eligibility: ServiceCatalogEligibility;
  durationOptions: ServiceCatalogDurationOption[];
  priceReference: ServiceCatalogPriceReference;
  practicalChecklist: ServiceCatalogPracticalChecklistItem[];
}

const EMPTY_CATALOG_FORM: CatalogFormState = {
  code: '',
  nameEn: '',
  nameAr: '',
  requiresPracticalExam: false,
  professionIds: [],
  requirements: { minYearsExperience: 0, minRating: 0, requiredDocumentTypes: [] },
  eligibility: { minYearsExperience: 0, minRating: 0 },
  durationOptions: [],
  priceReference: { min: 0, max: 0, currency: 'EGP' },
  practicalChecklist: [],
};

/**
 * Generates a stable, unique id for a dynamically added form row so React never
 * sees duplicate or missing keys when options are added, edited or removed.
 */
let catalogRowSequence = 0;
function createRowId() {
  catalogRowSequence += 1;
  return `catalog-row-${catalogRowSequence}`;
}

/**
 * Visually separates a group of related fields into a consistent, scannable card.
 */
function FormSection({
  icon: Icon,
  title,
  description,
  action,
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn('rounded-xl border border-border bg-secondary/40 p-4 sm:p-5', className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** Repeated empty-state placeholder used by the dynamic list sections. */
function EmptyRows({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-card/60 px-4 py-6 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

/** Maps a catalog item (or `null` for a new one) onto the editable form state. */
function buildFormState(initialData: ServiceCatalogItem | null): CatalogFormState {
  if (!initialData) return EMPTY_CATALOG_FORM;
  return {
    code: initialData.code || '',
    nameEn: initialData.nameEn || '',
    nameAr: initialData.nameAr || '',
    requiresPracticalExam: initialData.requiresPracticalExam || false,
    professionIds: initialData.professions?.map((p) => p.id) || [],
    requirements: initialData.requirements || EMPTY_CATALOG_FORM.requirements,
    eligibility: initialData.eligibility || EMPTY_CATALOG_FORM.eligibility,
    durationOptions: initialData.durationOptions || [],
    priceReference: initialData.priceReference || EMPTY_CATALOG_FORM.priceReference,
    practicalChecklist: initialData.practicalChecklist || [],
  };
}

/**
 * Service Catalog Create/Edit Form
 */
export function ServiceCatalogForm({
  initialData,
  onSubmit,
  onClose,
  isLoading,
}: {
  initialData: ServiceCatalogItem | null;
  onSubmit: (data: ServiceCatalogCreateRequest) => Promise<{ success: boolean; error?: string }>;
  onClose: () => void;
  isLoading: boolean;
}) {
  const { professions } = useProfessions();
  const [formData, setFormData] = useState<CatalogFormState>(() => buildFormState(initialData));
  // Parallel id lists keep dynamic rows keyed by a stable identity without
  // leaking any extra field into the submitted payload.
  const [durationKeys, setDurationKeys] = useState<string[]>(() =>
    (initialData?.durationOptions ?? []).map(() => createRowId()),
  );
  const [checklistKeys, setChecklistKeys] = useState<string[]>(() =>
    (initialData?.practicalChecklist ?? []).map(() => createRowId()),
  );

  // Dismiss the dialog with the keyboard for accessibility (WCAG 2.1.2).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const toggleProfession = (id: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      professionIds: checked
        ? [...prev.professionIds, id]
        : prev.professionIds.filter((professionId) => professionId !== id),
    }));
  };

  const addDurationOption = () => {
    setFormData((prev) => ({
      ...prev,
      durationOptions: [...prev.durationOptions, { minutes: 30, labelEn: '', labelAr: '' }],
    }));
    setDurationKeys((prev) => [...prev, createRowId()]);
  };

  const updateDurationOption = (index: number, patch: Partial<ServiceCatalogDurationOption>) => {
    setFormData((prev) => {
      const next = [...prev.durationOptions];
      next[index] = { ...next[index], ...patch };
      return { ...prev, durationOptions: next };
    });
  };

  const removeDurationOption = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      durationOptions: prev.durationOptions.filter((_, i) => i !== index),
    }));
    setDurationKeys((prev) => prev.filter((_, i) => i !== index));
  };

  const addChecklistItem = () => {
    setFormData((prev) => ({
      ...prev,
      practicalChecklist: [...prev.practicalChecklist, { item: '', required: false }],
    }));
    setChecklistKeys((prev) => [...prev, createRowId()]);
  };

  const updateChecklistItem = (index: number, patch: Partial<ServiceCatalogPracticalChecklistItem>) => {
    setFormData((prev) => {
      const next = [...prev.practicalChecklist];
      next[index] = { ...next[index], ...patch };
      return { ...prev, practicalChecklist: next };
    });
  };

  const removeChecklistItem = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      practicalChecklist: prev.practicalChecklist.filter((_, i) => i !== index),
    }));
    setChecklistKeys((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      {/* Fixed header */}
      <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
        <div className="min-w-0 space-y-1">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            {initialData ? 'Edit Service Catalog' : 'Create Service Catalog'}
          </h2>
          <p className="text-sm text-muted-foreground">
            {initialData
              ? 'Update the details, requirements and pricing for this service.'
              : 'Define a new service, its requirements and pricing.'}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close dialog"
          className="-me-2 shrink-0 text-muted-foreground"
        >
          <X className="h-4 w-4" />
        </Button>
      </header>

      {/* Independently scrollable body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Basic Information */}
          <FormSection
            icon={FileText}
            title="Basic Information"
            description="Identifying details shown across the console."
            className="lg:col-span-2"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="code">
                  Code <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="code"
                  type="text"
                  className="font-mono"
                  value={formData.code}
                  onChange={(e) => setFormData((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nameEn">
                  Name (English) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="nameEn"
                  type="text"
                  value={formData.nameEn}
                  onChange={(e) => setFormData((prev) => ({ ...prev, nameEn: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="nameAr">
                  Name (Arabic) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="nameAr"
                  type="text"
                  dir="rtl"
                  value={formData.nameAr}
                  onChange={(e) => setFormData((prev) => ({ ...prev, nameAr: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-lg border border-border bg-card p-3">
              <Checkbox
                id="requiresPracticalExam"
                checked={formData.requiresPracticalExam}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, requiresPracticalExam: checked === true }))
                }
              />
              <div className="space-y-0.5">
                <Label htmlFor="requiresPracticalExam" className="cursor-pointer">
                  Requires Practical Exam
                </Label>
                <p className="text-xs text-muted-foreground">
                  Providers must complete a practical exam before offering this service.
                </p>
              </div>
            </div>
          </FormSection>

          {/* Professions */}
          <FormSection
            icon={Briefcase}
            title="Professions"
            description="Choose the professions eligible for this service (up to five)."
            className="lg:col-span-2"
          >
            {professions.length === 0 ? (
              <EmptyRows
                title="No professions available"
                hint="Create professions first, then assign them to this service."
              />
            ) : (
              <div className="grid max-h-56 gap-1.5 overflow-y-auto rounded-lg border border-border bg-card p-2 sm:grid-cols-2">
                {professions.map((profession, index) => (
                  <label
                    key={profession.id || profession.code || `profession-${index}`}
                    className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors hover:bg-secondary/60"
                  >
                    <Checkbox
                      checked={formData.professionIds.includes(profession.id)}
                      onCheckedChange={(checked) => toggleProfession(profession.id, checked === true)}
                    />
                    <span className="truncate">
                      {profession.nameEn}{' '}
                      <span className="text-muted-foreground">({profession.code})</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </FormSection>

          {/* Requirements */}
          <FormSection
            icon={ClipboardList}
            title="Requirements"
            description="Minimum qualifications a provider must meet."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reqYearsExp">Min Years Experience</Label>
                <Input
                  id="reqYearsExp"
                  type="number"
                  min="0"
                  value={formData.requirements.minYearsExperience ?? 0}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      requirements: { ...prev.requirements, minYearsExperience: parseInt(e.target.value) || 0 },
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reqMinRating">Min Rating</Label>
                <Input
                  id="reqMinRating"
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  value={formData.requirements.minRating ?? 0}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      requirements: { ...prev.requirements, minRating: parseFloat(e.target.value) || 0 },
                    }))
                  }
                />
              </div>
            </div>
          </FormSection>

          {/* Eligibility */}
          <FormSection
            icon={UserCheck}
            title="Eligibility"
            description="Additional criteria checked during provider review."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="eligYearsExp">Min Years Experience</Label>
                <Input
                  id="eligYearsExp"
                  type="number"
                  min="0"
                  value={formData.eligibility.minYearsExperience ?? 0}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      eligibility: { ...prev.eligibility, minYearsExperience: parseInt(e.target.value) || 0 },
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="eligMinRating">Min Rating</Label>
                <Input
                  id="eligMinRating"
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  value={formData.eligibility.minRating ?? 0}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      eligibility: { ...prev.eligibility, minRating: parseFloat(e.target.value) || 0 },
                    }))
                  }
                />
              </div>
            </div>
          </FormSection>

          {/* Duration Options */}
          <FormSection
            icon={Clock}
            title="Duration Options"
            description="Session lengths providers can select when offering this service."
            className="lg:col-span-2"
            action={
              <Button type="button" variant="outline" size="sm" onClick={addDurationOption}>
                <Plus className="h-4 w-4" />
                Add Duration Option
              </Button>
            }
          >
            {formData.durationOptions.length === 0 ? (
              <EmptyRows
                title="No duration options yet"
                hint="Add standard session lengths so providers can choose from a consistent list."
              />
            ) : (
              <ul className="space-y-2">
                {formData.durationOptions.map((opt, index) => (
                  <li
                    key={durationKeys[index]}
                    className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-card p-2.5 sm:grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center"
                  >
                    <Input
                      type="number"
                      min="5"
                      max="480"
                      step="5"
                      placeholder="Minutes"
                      aria-label="Duration in minutes"
                      value={opt.minutes}
                      onChange={(e) => updateDurationOption(index, { minutes: parseInt(e.target.value) || 0 })}
                    />
                    <Input
                      type="text"
                      placeholder="Label (English)"
                      aria-label="Duration label in English"
                      value={opt.labelEn}
                      onChange={(e) => updateDurationOption(index, { labelEn: e.target.value })}
                    />
                    <Input
                      type="text"
                      dir="rtl"
                      placeholder="Label (Arabic)"
                      aria-label="Duration label in Arabic"
                      value={opt.labelAr}
                      onChange={(e) => updateDurationOption(index, { labelAr: e.target.value })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeDurationOption(index)}
                      aria-label="Remove duration option"
                      className="justify-self-end text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </FormSection>

          {/* Price Reference */}
          <FormSection
            icon={Wallet}
            title="Price Reference"
            description="Typical price range, in Egyptian Pound (EGP)."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="priceMin">Min Price</Label>
                <div className="relative">
                  <Input
                    id="priceMin"
                    type="number"
                    min="0"
                    className="pe-14"
                    value={formData.priceReference.min ?? 0}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        priceReference: { ...prev.priceReference, min: parseInt(e.target.value) || 0 },
                      }))
                    }
                  />
                  <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                    EGP
                  </span>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="priceMax">Max Price</Label>
                <div className="relative">
                  <Input
                    id="priceMax"
                    type="number"
                    min="0"
                    className="pe-14"
                    value={formData.priceReference.max ?? 0}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        priceReference: { ...prev.priceReference, max: parseInt(e.target.value) || 0 },
                      }))
                    }
                  />
                  <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                    EGP
                  </span>
                </div>
              </div>
            </div>
          </FormSection>

          {/* Practical Exam Checklist */}
          <FormSection
            icon={ListChecks}
            title="Practical Exam Checklist"
            description="Items assessed during the practical exam."
            action={
              <Button type="button" variant="outline" size="sm" onClick={addChecklistItem}>
                <Plus className="h-4 w-4" />
                Add Item
              </Button>
            }
          >
            {formData.practicalChecklist.length === 0 ? (
              <EmptyRows
                title="No checklist items yet"
                hint="Add the steps an examiner must verify."
              />
            ) : (
              <ul className="space-y-2">
                {formData.practicalChecklist.map((chk, index) => (
                  <li
                    key={checklistKeys[index]}
                    className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-card p-2.5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
                  >
                    <Input
                      type="text"
                      placeholder="Checklist item"
                      aria-label="Checklist item"
                      value={chk.item}
                      onChange={(e) => updateChecklistItem(index, { item: e.target.value })}
                    />
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                      <Checkbox
                        checked={chk.required}
                        onCheckedChange={(checked) => updateChecklistItem(index, { required: checked === true })}
                      />
                      Required
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeChecklistItem(index)}
                      aria-label="Remove checklist item"
                      className="justify-self-end text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </FormSection>
        </div>
      </div>

      {/* Fixed footer */}
      <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-border bg-secondary/30 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Saving...' : (initialData ? 'Update' : 'Create')}
        </Button>
      </footer>
    </form>
  );
}
