import React from "react";
import { RoleGuard } from "@/components/shared/RoleGuard";
import { ProviderShell } from "@/components/layouts/ProviderShell";

export default function ProviderLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="provider">
      <ProviderShell>{children}</ProviderShell>
    </RoleGuard>
  );
}
