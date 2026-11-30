import React from "react";
import type { Metadata } from "next";
import { PatientBookingsListView } from "@/features/patient/bookings/components/PatientBookingsListView";

export const metadata: Metadata = {
  title: "My Bookings"
};

export default function PatientBookingsPage() {
  return <PatientBookingsListView />;
}
