import React from "react";
import type { Metadata } from "next";
import { PatientBookingDetailView } from "@/features/patient/bookings/components/PatientBookingDetailView";

export const metadata: Metadata = {
  title: "Booking Details"
};

export default async function PatientBookingDetailPage({
  params
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return <PatientBookingDetailView bookingId={bookingId} />;
}
