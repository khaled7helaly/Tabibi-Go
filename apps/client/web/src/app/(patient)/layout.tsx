import React from "react";
import { RoleGuard } from "@/components/shared/RoleGuard";
import { PatientShell } from "@/components/layouts/PatientShell";

export default function PatientLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="patient">
      <PatientShell>{children}</PatientShell>
    </RoleGuard>
  );
}
