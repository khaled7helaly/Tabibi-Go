import React from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { ServiceDiscoveryView } from "@/features/services/components/ServiceDiscoveryView";
import { publicServicesService } from "@/features/services/services/services.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Available Services"
};

export default async function ServicesPage() {
  const [servicesRes, professionsRes] = await Promise.all([
    publicServicesService.serverDiscover({ limit: 12 }),
    publicServicesService.serverListProfessions()
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Available Healthcare Services"
        description="Explore verified home nursing and physical therapy services available in your governorate."
      />
      <ServiceDiscoveryView
        initialServices={servicesRes?.data || []}
        initialPagination={servicesRes?.pagination || null}
        initialProfessions={professionsRes?.data?.professions || []}
      />
    </div>
  );
}
