import React from "react";
import type { Metadata } from "next";
import { PatientRequestsListView } from "@/features/patient/requests/components/PatientRequestsListView";

export const metadata: Metadata = {
  title: "My Service Requests"
};

export default function PatientRequestsPage() {
  return <PatientRequestsListView />;
}
