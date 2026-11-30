import React from "react";
import type { Metadata } from "next";
import { ProviderBookingChatView } from "@/features/provider/chat/components/ProviderBookingChatView";

export const metadata: Metadata = {
  title: "Booking Chat"
};

export default async function ProviderBookingChatPage({
  params
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return <ProviderBookingChatView bookingId={bookingId} />;
}
