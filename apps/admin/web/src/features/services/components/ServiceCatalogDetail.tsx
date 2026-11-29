/**
 * src/features/services/components/ServiceCatalogDetail.tsx
 * ------------------------------------------------------------------
 * Detailed view for a service catalog item.
 */

'use client';

import { useState } from 'react';
import { CheckCircle, XCircle, ArrowLeft, Edit } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { getCatalogStatusBadgeClass, getCatalogStatusLabel, type ServiceCatalogItem } from '../hooks/useServices';
import type { ServiceActionResult } from '../types';

interface ServiceCatalogDetailProps {
  item: ServiceCatalogItem | null;
  onClose: () => void;
  onEdit?: (item: ServiceCatalogItem) => void;
  onActivate?: (id: string) => Promise<ServiceActionResult>;
  onDeactivate?: (id: string) => Promise<ServiceActionResult>;
}

export function ServiceCatalogDetail({ item, onClose, onEdit, onActivate, onDeactivate }: ServiceCatalogDetailProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'requirements' | 'checklist' | 'durations'>('overview');
  const [confirmAction, setConfirmAction] = useState<'activate' | 'deactivate' | null>(null);

  if (!item) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Select a catalog item to view details</p>
      </div>
    );
  }

  const handleAction = async (action: 'activate' | 'deactivate') => {
    if (action === 'activate' && onActivate) {
      const result = await onActivate(item.id);
      if (result.success) {
        toast.success('Item activated');
        onClose(); // Refresh will happen via parent
      } else {
        toast.error(result.error ?? 'Failed to activate item');
      }
    } else if (action === 'deactivate' && onDeactivate) {
      const result = await onDeactivate(item.id);
      if (result.success) {
        toast.success('Item deactivated');
        onClose();
      } else {
        toast.error(result.error ?? 'Failed to deactivate item');
      }
    }
    setConfirmAction(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={onClose}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h2 className="text-2xl font-bold">{item.nameEn}</h2>
              <p className="text-muted-foreground">{item.nameAr}</p>
            </div>
            <Badge className={getCatalogStatusBadgeClass(item.isActive)}>
              {getCatalogStatusLabel(item.isActive)}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1 font-mono">Code: {item.code}</p>
        </div>
        <div className="flex items-center gap-2">
          {onEdit && (
            <Button variant="outline" onClick={() => onEdit(item)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
          )}
          {!item.isActive && onActivate ? (
            <Button variant="default" onClick={() => setConfirmAction('activate')}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Activate
            </Button>
          ) : item.isActive && onDeactivate ? (
            <Button variant="destructive" onClick={() => setConfirmAction('deactivate')}>
              <XCircle className="mr-2 h-4 w-4" />
              Deactivate
            </Button>
          ) : null}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as typeof activeTab)}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="requirements">Requirements</TabsTrigger>
          <TabsTrigger value="checklist">Checklist</TabsTrigger>
          <TabsTrigger value="durations">Durations</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Code</Label>
                  <p className="font-mono font-medium">{item.code}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Name (English)</Label>
                  <p>{item.nameEn}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Name (Arabic)</Label>
                  <p>{item.nameAr}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Requires Practical Exam</Label>
                  <Badge variant={item.requiresPracticalExam ? 'default' : 'outline'}>
                    {item.requiresPracticalExam ? 'Yes' : 'No'}
                  </Badge>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Status</Label>
                  <Badge className={getCatalogStatusBadgeClass(item.isActive)}>
                    {getCatalogStatusLabel(item.isActive)}
                  </Badge>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Created</Label>
                  <p>{new Date(item.createdAt).toLocaleString()}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Updated</Label>
                  <p>{new Date(item.updatedAt).toLocaleString()}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Professions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {item.professions.map((p, index) => (
                    <Badge key={p.id || p.nameEn || `profession-${index}`} variant="outline" className="text-sm">
                      {p.nameEn} ({p.code})
                    </Badge>
                  ))}
                  {item.professions.length === 0 && (
                    <p className="text-muted-foreground text-sm">No professions assigned</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {item.priceReference && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Price Reference (EGP)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {item.priceReference.min && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Min Price</Label>
                      <p className="font-medium">{item.priceReference.min.toLocaleString()} EGP</p>
                    </div>
                  )}
                  {item.priceReference.max && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Max Price</Label>
                      <p className="font-medium">{item.priceReference.max.toLocaleString()} EGP</p>
                    </div>
                  )}
                  {!item.priceReference.min && !item.priceReference.max && (
                    <p className="text-muted-foreground">No price reference set</p>
                  )}
                </CardContent>
              </Card>
            )}

            {item.eligibility && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Eligibility</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {item.eligibility.minYearsExperience !== undefined && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Min Years Experience</Label>
                      <p>{item.eligibility.minYearsExperience}</p>
                    </div>
                  )}
                  {item.eligibility.minRating !== undefined && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Min Rating</Label>
                      <p>{item.eligibility.minRating}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Requirements */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Requirements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Min Years Experience</Label>
                  <p>{item.requirements.minYearsExperience || 'Not set'}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Min Rating</Label>
                  <p>{item.requirements.minRating || 'Not set'}</p>
                </div>
              </div>
              {item.requirements.requiredDocumentTypes && item.requirements.requiredDocumentTypes.length > 0 && (
                <div>
                  <Label className="text-xs text-muted-foreground">Required Document Types</Label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {item.requirements.requiredDocumentTypes.map((doc, i) => (
                      <Badge key={`${doc}-${i}`} variant="outline">{doc}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Requirements Tab */}
        <TabsContent value="requirements" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Requirements Detail</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Min Years Experience</Label>
                  <p className="text-2xl font-bold">{item.requirements.minYearsExperience || 0}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Min Rating</Label>
                  <p className="text-2xl font-bold">{item.requirements.minRating || 0}</p>
                </div>
              </div>
              {item.requirements.requiredDocumentTypes && item.requirements.requiredDocumentTypes.length > 0 && (
                <div>
                  <Label className="text-xs text-muted-foreground">Required Document Types</Label>
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    {item.requirements.requiredDocumentTypes.map((doc, i) => (
                      <li key={`${doc}-${i}`}>{doc}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {item.eligibility && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Eligibility Criteria</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label className="text-xs text-muted-foreground">Min Years Experience</Label>
                    <p className="text-2xl font-bold">{item.eligibility.minYearsExperience || 'Not set'}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Min Rating</Label>
                    <p className="text-2xl font-bold">{item.eligibility.minRating || 'Not set'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Checklist Tab */}
        <TabsContent value="checklist" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Practical Exam Checklist</CardTitle>
            </CardHeader>
            <CardContent>
              {item.practicalChecklist && item.practicalChecklist.length > 0 ? (
                <div className="space-y-3">
                  {item.practicalChecklist.map((chk, idx) => (
                    <div key={`${chk.item}-${idx}`} className="flex items-center gap-3 p-3 border rounded-lg bg-muted/30">
                      <Checkbox
                        checked={chk.required}
                        disabled
                        className="h-5 w-5"
                      />
                      <span className="flex-1">{chk.item}</span>
                      {chk.required && <Badge variant="default" className="text-xs">Required</Badge>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">No checklist items defined</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Durations Tab */}
        <TabsContent value="durations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Duration Options</CardTitle>
            </CardHeader>
            <CardContent>
              {item.durationOptions && item.durationOptions.length > 0 ? (
                <div className="space-y-3">
                  {item.durationOptions.map((opt, idx) => (
                    <div key={`${opt.minutes}-${idx}`} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                      <div>
                        <p className="font-medium">{opt.minutes} minutes</p>
                        <p className="text-sm text-muted-foreground">
                          EN: {opt.labelEn || 'Not set'} | AR: {opt.labelAr || 'Not set'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">No duration options defined</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Confirmation Dialogs */}
      <Dialog open={confirmAction === 'activate'} onOpenChange={open => !open && setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Activate Catalog Item</DialogTitle>
          </DialogHeader>
          <p>Are you sure you want to activate "<strong>{item.nameEn}</strong>"?</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
            <Button onClick={() => handleAction('activate')}>Activate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmAction === 'deactivate'} onOpenChange={open => !open && setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate Catalog Item</DialogTitle>
          </DialogHeader>
          <p>Are you sure you want to deactivate "<strong>{item.nameEn}</strong>"?</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => handleAction('deactivate')}>Deactivate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}