import React from "react";
import Image from "next/image";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import {
  ShieldCheck,
  HeartPulse,
  Stethoscope,
  ClipboardCheck,
  MessageSquare,
  ArrowRight,
  CalendarClock
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ServiceCard } from "@/features/services/components/ServiceCard";
import { publicServicesService } from "@/features/services/services/services.service";
import { siteConfig } from "@/config/site";

export const revalidate = 300;

export const metadata: Metadata = {
  title: {
    absolute: "Tabibi Go — Licensed Home-Visit Healthcare in Egypt"
  },
  description: siteConfig.description,
  openGraph: {
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    url: "https://tabibigo.com",
    siteName: siteConfig.name,
    locale: "en_EG",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description
  },
  alternates: {
    canonical: "https://tabibigo.com",
    languages: {
      en: "https://tabibigo.com",
      ar: "https://tabibigo.com/ar"
    }
  }
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteConfig.name,
  url: "https://tabibigo.com",
  description: siteConfig.description,
  contactPoint: {
    "@type": "ContactPoint",
    telephone: siteConfig.supportPhone,
    email: siteConfig.supportEmail,
    contactType: "customer support",
    areaServed: "EG",
    availableLanguage: ["English", "Arabic"]
  },
  address: {
    "@type": "PostalAddress",
    addressCountry: "EG",
    addressLocality: "Cairo"
  }
};

export default async function HomePage() {
  const [servicesRes, professionsRes] = await Promise.all([
    publicServicesService.serverDiscover({ limit: 3 }),
    publicServicesService.serverListProfessions()
  ]);

  const featuredServices = servicesRes?.data || [];
  const professions = professionsRes?.data?.professions || [];

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-linear-to-b from-teal-50/70 via-white to-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <Badge tone="info" className="px-3 py-1 text-xs">
              <ShieldCheck className="h-3.5 w-3.5" />
              MOHP &amp; Syndicate Licensed Home Care
            </Badge>

            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Verified home healthcare delivered safely to your doorstep.
            </h1>

            <p className="max-w-2xl text-lg leading-relaxed text-slate-600">
              Tabibi Go connects patients across Egypt with credential-verified
              Nurses and Physical Therapists. Request a visit, review practitioner
              offers, confirm your booking, and coordinate care directly.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/services">
                <Button size="lg">
                  Browse Healthcare Services
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/register?role=patient">
                <Button variant="outline" size="lg">
                  Request a Home Visit
                </Button>
              </Link>
              <Link href="/register?role=provider">
                <Button variant="ghost" size="lg">
                  Join as a Provider
                </Button>
              </Link>
            </div>

            {professions.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-slate-500">
                <span>Active Clinical Specialties:</span>
                {professions.map((prof) => (
                  <Badge key={prof._id} tone="neutral">
                    {prof.name}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-teal-100 bg-white p-4 shadow-lg">
                <Image
                src="/images/hero-care.svg"
                alt="Tabibi Go home-visit healthcare overview"
                width={600}
                height={400}
                className="w-full rounded-2xl"
                style={{ height: "auto" }}
                priority
                unoptimized
              />
            </div>
          </div>
        </div>
      </section>

      {/* Core Dual Flows */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            How Tabibi Go Works
          </h2>
          <p className="mt-2 text-slate-600">
            Separate, purpose-built workflows for Patients seeking home care and
            Healthcare Providers delivering clinical visits.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <Card className="border-teal-200/80 bg-linear-to-br from-white to-teal-50/40">
            <CardContent className="space-y-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-700 text-white">
                  <HeartPulse className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    For Patients &amp; Families
                  </h3>
                  <p className="text-xs text-slate-500">
                    Transparent selection &amp; verified home visits
                  </p>
                </div>
              </div>

              <ol className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                    1
                  </span>
                  <span>
                    Browse services or create a custom home-visit request with your
                    preferred date and address.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                    2
                  </span>
                  <span>
                    Receive applications from qualified providers with proposed
                    times and transparent EGP pricing.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                    3
                  </span>
                  <span>
                    Select one practitioner to confirm your booking and coordinate
                    directly via booking chat.
                  </span>
                </li>
              </ol>

              <Link href="/register?role=patient" className="inline-block">
                <Button size="sm">Start as Patient</Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="border-slate-300/80 bg-linear-to-br from-white to-slate-100/60">
            <CardContent className="space-y-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-teal-300">
                  <Stethoscope className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    For Healthcare Providers
                  </h3>
                  <p className="text-xs text-slate-500">
                    Licensed Nurses &amp; Physical Therapists
                  </p>
                </div>
              </div>

              <ol className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-800">
                    1
                  </span>
                  <span>
                    Complete your clinical profile and upload MOHP license,
                    syndicate card, and BLS credentials for review.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-800">
                    2
                  </span>
                  <span>
                    View open patient requests in your service area and submit
                    offers with your available time.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-800">
                    3
                  </span>
                  <span>
                    Manage confirmed bookings, weekly availability, and post-booking
                    patient chat from one clinical workspace.
                  </span>
                </li>
              </ol>

              <Link href="/register?role=provider" className="inline-block">
                <Button variant="secondary" size="sm">
                  Apply as Provider
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Featured Services */}
      <section className="border-t border-slate-200/80 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Available Home-Visit Services
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Published services from approved Tabibi Go practitioners.
              </p>
            </div>
            <Link href="/services">
              <Button variant="outline" size="sm">
                View All Services
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          {featuredServices.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {featuredServices.map((service) => (
                <ServiceCard key={service._id} service={service} />
              ))}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {[
                {
                  icon: <ClipboardCheck className="h-5 w-5 text-teal-700" />,
                  title: "Post-Operative Nursing Care",
                  desc: "Wound dressing, vital sign monitoring, IV therapy, and medication administration at home."
                },
                {
                  icon: <CalendarClock className="h-5 w-5 text-teal-700" />,
                  title: "Home Physical Therapy",
                  desc: "Orthopedic rehabilitation, post-stroke mobility sessions, and geriatric physiotherapy."
                },
                {
                  icon: <MessageSquare className="h-5 w-5 text-teal-700" />,
                  title: "Custom Care Requests",
                  desc: "Describe your home-care needs and receive tailored proposals from verified specialists."
                }
              ].map((item) => (
                <Card key={item.title}>
                  <CardContent className="space-y-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50">
                      {item.icon}
                    </span>
                    <h3 className="font-semibold text-slate-900">{item.title}</h3>
                    <p className="text-sm text-slate-600">{item.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
