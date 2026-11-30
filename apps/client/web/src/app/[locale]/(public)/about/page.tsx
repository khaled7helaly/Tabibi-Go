import React from "react";
import { Link } from "@/i18n/navigation";
import type { Metadata } from "next";
import { ShieldCheck, Award, Users, Stethoscope } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/shared/PageHeader";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn how Tabibi Go verifies nurses and physical therapists with MOHP licensing, syndicate membership, and BLS credentials to deliver safe home-visit care across Egypt.",
  openGraph: {
    title: "About Tabibi Go",
    description:
      "Strict clinical verification, patient-first design, and focused specialties for safe home-visit healthcare in Egypt.",
    url: "https://tabibigo.com/about",
    siteName: "Tabibi Go",
    type: "website"
  },
  twitter: {
    card: "summary",
    title: "About Tabibi Go",
    description:
      "Strict clinical verification, patient-first design, and focused specialties for safe home-visit healthcare in Egypt."
  },
  alternates: {
    canonical: "https://tabibigo.com/about",
    languages: {
      en: "https://tabibigo.com/about",
      ar: "https://tabibigo.com/ar/about"
    }
  }
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="About Tabibi Go"
        description="Raising the standard of safe, transparent home-visit healthcare in Egypt."
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <ShieldCheck className="h-7 w-7 text-teal-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Strict Clinical Verification
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Every nurse and physical therapist on Tabibi Go undergoes
              multi-stage document verification, including Egyptian Ministry of
              Health and Population (MOHP) practice licensing, Syndicate
              membership validation, National ID checks, and Basic Life Support
              (BLS) certification.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <Users className="h-7 w-7 text-teal-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Built Around Patient Choice
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Patients can book published home-care services directly or post a
              custom care request to compare provider profiles, ratings, and
              proposed visit schedules before selecting their practitioner.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <Award className="h-7 w-7 text-teal-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Focused Clinical Specialties
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Tabibi Go specializes in home Nursing and Physical Therapy visits,
              ensuring every service request is matched with qualified clinical
              practitioners equipped for in-home recovery and chronic care.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <Stethoscope className="h-7 w-7 text-teal-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Privacy &amp; Safety First
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Patient street addresses and clinical notes are kept private until
              a booking is confirmed, and provider credential documents are stored
              in isolated access-controlled storage.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-teal-900 p-8 text-white">
        <div className="space-y-1">
          <h2 className="text-xl font-bold">Ready to get started?</h2>
          <p className="text-sm text-teal-100">
            Explore services or create your Patient or Provider account today.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/services">
            <Button variant="secondary">Explore Services</Button>
          </Link>
          <Link href="/register">
            <Button className="bg-white text-teal-900 hover:bg-teal-50">
              Create Account
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
