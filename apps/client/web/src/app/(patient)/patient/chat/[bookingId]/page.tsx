import React from "react";
import type { Metadata } from "next";
import { PatientBookingChatView } from "@/features/patient/chat/components/PatientBookingChatView";

export const metadata: Metadata = {
  title: "Booking Chat"
};

export default async function PatientBookingChatPage({
  params
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return <PatientBookingChatView bookingId={bookingId} />;
}
