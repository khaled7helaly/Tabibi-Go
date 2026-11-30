import React from "react";
import type { Metadata } from "next";
import { PatientDashboardView } from "@/features/patient/components/PatientDashboardView";

export const metadata: Metadata = {
  title: "Patient Dashboard"
};

export default function PatientDashboardPage() {
  return <PatientDashboardView />;
}
