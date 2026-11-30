import React from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { ServiceDiscoveryView } from "@/features/services/components/ServiceDiscoveryView";
import { publicServicesService } from "@/features/services/services/services.service";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Available Services",
  description:
    "Browse home-visit Nursing and Physical Therapy services from MOHP-verified practitioners across Egypt. Filter by specialty, compare pricing, and book a home visit today.",
  openGraph: {
    title: "Home-Visit Healthcare Services — Tabibi Go",
    description:
      "Browse home-visit Nursing and Physical Therapy services from MOHP-verified practitioners across Egypt.",
    url: "https://tabibigo.com/services",
    siteName: "Tabibi Go",
    type: "website"
  },
  twitter: {
    card: "summary",
    title: "Home-Visit Healthcare Services — Tabibi Go",
    description:
      "Browse home-visit Nursing and Physical Therapy services from MOHP-verified practitioners across Egypt."
  },
  alternates: {
    canonical: "https://tabibigo.com/services",
    languages: {
      en: "https://tabibigo.com/services",
      ar: "https://tabibigo.com/ar/services"
    }
  }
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
