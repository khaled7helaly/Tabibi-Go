import React from "react";
import type { Metadata } from "next";
import { ProviderApplicationsView } from "@/features/provider/applications/components/ProviderApplicationsView";

export const metadata: Metadata = {
  title: "Open Requests & Applications"
};

export default function ProviderApplicationsPage() {
  return <ProviderApplicationsView />;
}
