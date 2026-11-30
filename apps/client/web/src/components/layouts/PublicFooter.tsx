"use client";

import React from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { Stethoscope, ShieldCheck, Mail, MapPin } from "lucide-react";
import { siteConfig } from "@/config/site";

export function PublicFooter() {
  const t = useTranslations("Footer");

  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
                <Stethoscope className="h-5 w-5" />
              </span>
              <span className="text-lg font-bold text-white">{siteConfig.name}</span>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              {t("tagline")}
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-800/70 bg-teal-950/60 px-3 py-1 text-xs text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t("verified")}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              {t("platformHeading")}
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/services" className="rounded hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950">
                  {t("browseServices")}
                </Link>
              </li>
              <li>
                <Link href="/about" className="rounded hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950">
                  {t("about")}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="rounded hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950">
                  {t("contactSupport")}
                </Link>
              </li>
              <li>
                <Link href="/register" className="rounded hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950">
                  {t("join")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              {t("contactHeading")}
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-teal-400" />
                <span>{siteConfig.supportEmail}</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-teal-400" />
                <span>{siteConfig.location}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {siteConfig.name}. {t("rights")}</p>
          <p>{t("trustLine")}</p>
        </div>
      </div>
    </footer>
  );
}
