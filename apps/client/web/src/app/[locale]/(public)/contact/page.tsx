import React from "react";
import type { Metadata } from "next";
import { Mail, Phone, MapPin, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { PageHeader } from "@/components/shared/PageHeader";
import { ContactForm } from "@/components/forms/ContactForm";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach Tabibi Go support for questions about home-visit bookings, provider verification, or platform help. Available Saturday – Thursday, 9 AM – 8 PM EET.",
  openGraph: {
    title: "Contact Tabibi Go Support",
    description:
      "Questions about home-visit bookings or practitioner verification? Our team is available Saturday – Thursday, 9 AM – 8 PM EET.",
    url: "https://tabibigo.com/contact",
    siteName: "Tabibi Go",
    type: "website"
  },
  twitter: {
    card: "summary",
    title: "Contact Tabibi Go Support",
    description:
      "Questions about home-visit bookings or practitioner verification? Our team is available Saturday – Thursday, 9 AM – 8 PM EET."
  },
  alternates: {
    canonical: "https://tabibigo.com/contact",
    languages: {
      en: "https://tabibigo.com/contact",
      ar: "https://tabibigo.com/ar/contact"
    }
  }
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Contact Support"
        description="Questions about booking home care or practitioner verification? Reach our team."
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardContent className="space-y-5">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-teal-700" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Email</p>
                  <p className="text-sm text-slate-600">{siteConfig.supportEmail}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 text-teal-700" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Phone</p>
                  <p className="text-sm text-slate-600">{siteConfig.supportPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-teal-700" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Location</p>
                  <p className="text-sm text-slate-600">{siteConfig.location}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 text-teal-700" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Support Hours</p>
                  <p className="text-sm text-slate-600">
                    Saturday – Thursday, 9:00 AM – 8:00 PM EET
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
