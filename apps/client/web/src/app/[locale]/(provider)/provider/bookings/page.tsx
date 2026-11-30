import React from "react";
import type { Metadata } from "next";
import { ProviderBookingsListView } from "@/features/provider/bookings/components/ProviderBookingsListView";

export const metadata: Metadata = {
  title: "Provider Bookings"
};

export default function ProviderBookingsPage() {
  return <ProviderBookingsListView />;
}
