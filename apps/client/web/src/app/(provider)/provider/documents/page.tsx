import React from "react";
import type { Metadata } from "next";
import { ProviderDocumentsView } from "@/features/provider/documents/components/ProviderDocumentsView";

export const metadata: Metadata = {
  title: "Documents & Verification"
};

export default function ProviderDocumentsPage() {
  return <ProviderDocumentsView />;
}
