import React from "react";
import type { Metadata } from "next";
import { CreateServiceRequestForm } from "@/features/patient/requests/components/CreateServiceRequestForm";

export const metadata: Metadata = {
  title: "New Service Request"
};

export default function NewPatientRequestPage() {
  return <CreateServiceRequestForm />;
}
