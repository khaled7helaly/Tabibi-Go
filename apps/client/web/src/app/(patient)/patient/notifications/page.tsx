import React from "react";
import type { Metadata } from "next";
import { PatientNotificationsView } from "@/features/patient/notifications/components/PatientNotificationsView";

export const metadata: Metadata = {
  title: "Notifications"
};

export default function PatientNotificationsPage() {
  return <PatientNotificationsView />;
}
