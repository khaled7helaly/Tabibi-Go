import React from "react";
import type { Metadata } from "next";
import { ProviderApplicationDetailView } from "@/features/provider/applications/components/ProviderApplicationDetailView";

export const metadata: Metadata = {
  title: "Application Details"
};

export default async function ProviderApplicationDetailPage({
  params
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const { applicationId } = await params;
  return <ProviderApplicationDetailView applicationId={applicationId} />;
}
