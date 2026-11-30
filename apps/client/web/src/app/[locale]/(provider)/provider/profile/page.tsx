import React from "react";
import type { Metadata } from "next";
import { ProviderProfileView } from "@/features/provider/profile/components/ProviderProfileView";

export const metadata: Metadata = {
  title: "Provider Profile"
};

export default function ProviderProfilePage() {
  return <ProviderProfileView />;
}
