import React from "react";
import type { Metadata } from "next";
import { ProviderBookingDetailView } from "@/features/provider/bookings/components/ProviderBookingDetailView";

export const metadata: Metadata = {
  title: "Provider Booking Details"
};

export default async function ProviderBookingDetailPage({
  params
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return <ProviderBookingDetailView bookingId={bookingId} />;
}
