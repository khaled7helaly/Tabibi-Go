import React from "react";
import { Link } from "@/i18n/navigation";
import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { ServiceDetailView } from "@/features/services/components/ServiceDetailView";
import { publicServicesService } from "@/features/services/services/services.service";

export const revalidate = 300;

export async function generateMetadata({
  params
}: {
  params: Promise<{ serviceId: string; locale: string }>;
}): Promise<Metadata> {
  const { serviceId, locale } = await params;
  const response = await publicServicesService.serverGetDetail(serviceId);

  if (!response?.success || !response.data) {
    return { title: "Service Not Found" };
  }

  const { title, description } = response.data;
  const desc = description?.slice(0, 160);
  const isAr = locale === "ar";
  const canonical = `https://tabibigo.com/services/${serviceId}`;
  const canonicalAr = `https://tabibigo.com/ar/services/${serviceId}`;

  return {
    title,
    description: desc,
    openGraph: {
      title,
      description: desc,
      url: isAr ? canonicalAr : canonical,
      siteName: "Tabibi Go",
      type: "website"
    },
    twitter: { card: "summary", title, description: desc },
    alternates: {
      canonical,
      languages: { en: canonical, ar: canonicalAr }
    }
  };
}

export default async function ServiceDetailPage({
  params
}: {
  params: Promise<{ serviceId: string }>;
}) {
  const { serviceId } = await params;
  const response = await publicServicesService.serverGetDetail(serviceId);

  if (!response?.success || !response.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <EmptyState
          title="Service not available"
          description="This service may have been unpublished or removed by its provider."
          action={
            <Link href="/services">
              <Button>Browse Available Services</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <ServiceDetailView service={response.data} />
    </div>
  );
}
