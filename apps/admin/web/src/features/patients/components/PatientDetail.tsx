/**
 * src/features/patients/components/PatientDetail.tsx
 * ------------------------------------------------------------------
 * Detailed view for a patient with verifications history.
 */

'use client';

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { MapPin } from 'lucide-react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

import type { PatientDetail } from '../types';
import { getIdentityStatusBadgeClass, getGenderLabel, getVerificationStatusBadgeClass } from '../hooks/usePatients';

interface PatientDetailProps {
  patient: PatientDetail | null;
}

export function PatientDetail({ patient }: PatientDetailProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'verifications'>('overview');
  const [nowMs] = useState(() => Date.now());

  if (!patient) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <div className="space-y-3">
            <Skeleton className="h-8 w-32 mx-auto" />
            <Skeleton className="h-4 w-48 mx-auto" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">{patient.fullName || 'Unknown'}</h2>
          <p className="text-muted-foreground mt-1">
            {patient.gender ? `${getGenderLabel(patient.gender)}, ` : ''}
            {patient.dateOfBirth ? `${format(parseISO(patient.dateOfBirth), 'PPP')} (${Math.floor((nowMs - new Date(patient.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000))} years)` : 'Date of birth unknown'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge className={getIdentityStatusBadgeClass(patient.identityStatus)}>
            {patient.identityStatus.charAt(0).toUpperCase() + patient.identityStatus.slice(1)}
          </Badge>
          {patient.user && (
            <Badge variant={patient.user.isActive ? 'default' : 'secondary'}>
              {patient.user.isActive ? 'Active Account' : 'Inactive Account'}
            </Badge>
          )}
        </div>
      </div>

      <hr className="border-border" />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'overview' | 'verifications')} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="verifications">Verifications ({patient.verifications.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Gender</CardTitle>
              </CardHeader>
              <CardContent>{getGenderLabel(patient.gender)}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Governorate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-muted-foreground" />
                  {patient.governorate || '—'}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Area</CardTitle>
              </CardHeader>
              <CardContent>{patient.location.area || '—'}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Account Status</CardTitle>
              </CardHeader>
              <CardContent>
                {patient.user ? (
                  <Badge variant={patient.user.isActive ? 'default' : 'secondary'}>
                    {patient.user.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">No account</span>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Account Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-sm text-muted-foreground">Date of Birth</Label>
                  <p>{patient.dateOfBirth ? format(parseISO(patient.dateOfBirth), 'PPP') : '—'}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-sm text-muted-foreground">Identity Status</Label>
                  <Badge className={getIdentityStatusBadgeClass(patient.identityStatus)}>
                    {patient.identityStatus.charAt(0).toUpperCase() + patient.identityStatus.slice(1)}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <Label className="text-sm text-muted-foreground">Phone</Label>
                  <p>{patient.user?.phoneMasked || '—'}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-sm text-muted-foreground">Account Active</Label>
                  <p>{patient.user?.isActive ? 'Yes' : 'No'}</p>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-sm text-muted-foreground">Location</Label>
                  <p>
                    {patient.location.governorate || '—'}
                    {patient.location.area && `, ${patient.location.area}`}
                  </p>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-sm text-muted-foreground">Created</Label>
                  <p>{format(parseISO(patient.createdAt), 'PPp')}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="verifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Identity Verifications</CardTitle>
            </CardHeader>
            <CardContent>
              {patient.verifications.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No verification submissions</p>
              ) : (
                <div className="space-y-4">
                  {patient.verifications.map((verification) => (
                    <div
                      key={verification.id}
                      className="p-4 border rounded-lg hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <Badge className={getVerificationStatusBadgeClass(verification.status)}>
                            {verification.status.charAt(0).toUpperCase() + verification.status.slice(1)}
                          </Badge>
                          <div className="text-sm text-muted-foreground">
                            Submitted: {format(parseISO(verification.createdAt), 'PPp')}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          {verification.reviewedAt && (
                            <>
                              Reviewed: {format(parseISO(verification.reviewedAt), 'PPp')}
                              {verification.reviewedBy && ` by ${verification.reviewedBy.name}`}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

