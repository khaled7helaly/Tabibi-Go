import React from "react";
import { Link } from "@/i18n/navigation";
import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { PublicProviderView } from "@/features/providers/components/PublicProviderView";
import { publicProvidersService } from "@/features/providers/services/publicProviders.service";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Provider Profile"
};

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
