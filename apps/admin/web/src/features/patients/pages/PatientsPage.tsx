/**
 * src/features/patients/pages/PatientsPage.tsx
 * ------------------------------------------------------------------
 * Main patients management page with URL-synced filters for both patients and verifications.
 */

'use client';

import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Users, FileCheck, X, Shield } from 'lucide-react';
import { toast } from 'sonner';

import { PatientsTable } from '../components/PatientsTable';
import { PatientDetail } from '../components/PatientDetail';
import { PatientVerificationsTable } from '../components/PatientVerificationsTable';
import { PatientVerificationDetail } from '../components/PatientVerificationDetail';
import {
  usePatientsList,
  usePatientDetail,
  useVerificationsList,
  useVerificationActions,
} from '../hooks/usePatients';
import { useAccess } from '@/hooks/useAccess';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

type PatientsTab = 'patients' | 'verifications';

export function PatientsPage() {
  const access = useAccess();
  const canAccess = access.permissions.includes('patients');

  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedPatient, setSelectedPatient] = useState<string | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedVerification, setSelectedVerification] = useState<string | null>(null);
  const [verificationDialogOpen, setVerificationDialogOpen] = useState(false);

  // Keep the active tab in sync with the URL (`?tab=`).
  const urlTab = searchParams.get('tab');
  const activeTab: 'patients' | 'verifications' =
    urlTab === 'verifications' || urlTab === 'patients' ? urlTab : 'patients';

  // Patients list
  const {
    patients,
    total: patientsTotal,
    currentPage: patientsPage,
    isLoading: patientsLoading,
    refetch: refetchPatients,
    currentFilters: patientsFilters,
    handleFilterChange: handlePatientsFilterChange,
    handlePageChange: handlePatientsPageChange,
  } = usePatientsList();

  // Patient detail (fetched by id, so verifications/location are complete)
  const { patient: patientDetail } = usePatientDetail(detailDialogOpen ? selectedPatient : null);

  // Verifications list
  const {
    verifications,
    total: verificationsTotal,
    currentPage: verificationsPage,
    isLoading: verificationsLoading,
    refetch: refetchVerifications,
    currentFilters: verificationsFilters,
    handleFilterChange: handleVerificationsFilterChange,
    handlePageChange: handleVerificationsPageChange,
  } = useVerificationsList();

  // Verification actions
  const { approveVerification, rejectVerification } = useVerificationActions();

  const handleTabChange = (tab: string) => {
    const params = new URLSearchParams(searchParams);
    params.set('tab', tab as PatientsTab);
    setSearchParams(params, { replace: true });
  };

  const handlePatientClick = (patient: { id: string }) => {
    setSelectedPatient(patient.id);
    setDetailDialogOpen(true);
  };

  const handleCloseDetail = () => {
    setDetailDialogOpen(false);
    setSelectedPatient(null);
  };

  const handleVerificationClick = (verification: { id: string }) => {
    setSelectedVerification(verification.id);
    setVerificationDialogOpen(true);
  };

  const handleCloseVerification = () => {
    setVerificationDialogOpen(false);
    setSelectedVerification(null);
  };

  const handleApproveVerification = async (id: string) => {
    const result = await approveVerification(id);
    if (result.success) {
      toast.success('Verification approved');
      refetchVerifications();
      refetchPatients(); // identityStatus may have changed
    } else {
      toast.error(result.error ?? 'Failed to approve verification');
    }
  };

  const handleRejectVerification = async (id: string, reason: string) => {
    const result = await rejectVerification(id, reason);
    if (result.success) {
      toast.success('Verification rejected');
      refetchVerifications();
      refetchPatients(); // identityStatus may have changed
    } else {
      toast.error(result.error ?? 'Failed to reject verification');
    }
  };

  if (!canAccess) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Patients</h1>
            <p className="text-muted-foreground mt-1">Manage patients and identity verifications</p>
          </div>
        </div>
        <div className="rounded-lg border p-6 text-center">
          <Shield className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-medium">Access Denied</h3>
          <p className="mt-2 text-muted-foreground">
            You need the 'patients' permission to access this page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Patients</h1>
          <p className="text-muted-foreground mt-1">Manage patients and identity verifications</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => handleTabChange(value as PatientsTab)} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="patients">
            <Users className="mr-2 h-4 w-4" />
            Patients ({patientsTotal})
          </TabsTrigger>
          <TabsTrigger value="verifications">
            <FileCheck className="mr-2 h-4 w-4" />
            Verifications ({verificationsTotal})
          </TabsTrigger>
        </TabsList>

        {/* Patients Tab */}
        <TabsContent value="patients" className="space-y-4">
          <PatientsTable
            patients={patients}
            currentPage={patientsPage}
            total={patientsTotal}
            onPageChange={handlePatientsPageChange}
            onFilterChange={handlePatientsFilterChange}
            initialFilters={patientsFilters}
            isLoading={patientsLoading}
            onRowClick={handlePatientClick}
          />
        </TabsContent>

        {/* Verifications Tab */}
        <TabsContent value="verifications" className="space-y-4">
          <PatientVerificationsTable
            verifications={verifications}
            currentPage={verificationsPage}
            total={verificationsTotal}
            onPageChange={handleVerificationsPageChange}
            onFilterChange={handleVerificationsFilterChange}
            initialFilters={verificationsFilters}
            isLoading={verificationsLoading}
            onRowClick={handleVerificationClick}
            onApprove={handleApproveVerification}
            onReject={handleRejectVerification}
          />
        </TabsContent>
      </Tabs>

      {/* Patient Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <DialogTitle className="text-lg">Patient Details</DialogTitle>
            <Button variant="ghost" size="icon" onClick={handleCloseDetail} aria-label="Close">
              <X className="h-4 w-4" />
            </Button>
          </div>
          <PatientDetail patient={patientDetail} />
        </DialogContent>
      </Dialog>

      {/* Verification Detail Dialog */}
      <Dialog open={verificationDialogOpen} onOpenChange={setVerificationDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedVerification && (
            <PatientVerificationDetail
              verificationId={selectedVerification}
              onClose={handleCloseVerification}
              onApprove={handleApproveVerification}
              onReject={handleRejectVerification}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
