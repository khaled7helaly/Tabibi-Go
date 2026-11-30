import React from "react";
import type { Metadata } from "next";
import { PatientProfileView } from "@/features/patient/profile/components/PatientProfileView";

export const metadata: Metadata = {
  title: "Patient Profile"
};

export default function PatientProfilePage() {
  return <PatientProfileView />;
}
