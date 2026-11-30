import React from "react";
import { Link } from "@/i18n/navigation";
import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { PublicProviderView } from "@/features/providers/components/PublicProviderView";
import { publicProvidersService } from "@/features/providers/services/publicProviders.service";

export const revalidate = 300;

export async function generateMetadata({
  params
}: {
  params: Promise<{ providerId: string; locale: string }>;
}): Promise<Metadata> {
  const { providerId, locale } = await params;
  const response = await publicProvidersService.serverGetPublicProfile(providerId);

  if (!response?.success || !response.data) {
    return { title: "Provider Not Found" };
  }

  const provider = response.data.provider;
  const name = provider.fullName;
  const desc = provider.bio?.slice(0, 160) ??
    `Book a home visit with ${name}, a verified healthcare practitioner on Tabibi Go.`;
  const isAr = locale === "ar";
  const canonical = `https://tabibigo.com/providers/${providerId}`;
  const canonicalAr = `https://tabibigo.com/ar/providers/${providerId}`;

  return {
    title: name,
    description: desc,
    openGraph: {
      title: `${name} — Tabibi Go`,
      description: desc,
      url: isAr ? canonicalAr : canonical,
      siteName: "Tabibi Go",
      type: "profile"
    },
    twitter: { card: "summary", title: `${name} — Tabibi Go`, description: desc },
    alternates: {
      canonical,
      languages: { en: canonical, ar: canonicalAr }
    }
  };
}

export default async function PublicProviderProfilePage({
  params
}: {
  params: Promise<{ providerId: string }>;
}) {
  const { providerId } = await params;
  const response = await publicProvidersService.serverGetPublicProfile(providerId);

  if (!response?.success || !response.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <EmptyState
          title="Provider profile unavailable"
          description="This provider could not be found or is not currently active."
          action={
            <Link href="/services">
              <Button>Browse Services</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PublicProviderView data={response.data} />
    </div>
  );
}
