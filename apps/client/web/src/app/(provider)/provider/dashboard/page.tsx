import React from "react";
import type { Metadata } from "next";
import { ProviderDashboardView } from "@/features/provider/components/ProviderDashboardView";

export const metadata: Metadata = {
  title: "Provider Dashboard"
};

export default function ProviderDashboardPage() {
  return <ProviderDashboardView />;
}
