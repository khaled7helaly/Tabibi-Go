import React from "react";
import type { Metadata } from "next";
import { PatientRequestDetailView } from "@/features/patient/requests/components/PatientRequestDetailView";

export const metadata: Metadata = {
  title: "Request Details & Applications"
};

export default async function PatientRequestDetailPage({
  params
}: {
  params: Promise<{ requestId: string }>;
}) {
  const { requestId } = await params;
  return <PatientRequestDetailView requestId={requestId} />;
}
