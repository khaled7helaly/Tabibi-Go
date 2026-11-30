import React from "react";
import type { Metadata } from "next";
import { ProviderScheduleView } from "@/features/provider/schedule/components/ProviderScheduleView";

export const metadata: Metadata = {
  title: "Provider Schedule"
};

export default function ProviderSchedulePage() {
  return <ProviderScheduleView />;
}
