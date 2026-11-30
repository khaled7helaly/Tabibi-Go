import React from "react";
import type { Metadata } from "next";
import { ProviderServicesView } from "@/features/provider/services/components/ProviderServicesView";

export const metadata: Metadata = {
  title: "Provider Services"
};

export default function ProviderServicesPage() {
  return <ProviderServicesView />;
}
