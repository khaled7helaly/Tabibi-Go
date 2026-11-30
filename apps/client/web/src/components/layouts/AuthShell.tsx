import React from "react";
import Link from "next/link";
import { Stethoscope, ShieldCheck, ArrowLeft } from "lucide-react";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:grid lg:grid-cols-12">
      <aside className="hidden bg-linear-to-br from-teal-900 via-teal-800 to-slate-900 p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
        <div className="space-y-6">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
              <Stethoscope className="h-5 w-5 text-teal-200" />
            </span>
            <span className="text-xl font-bold tracking-tight">Tabibi Go</span>
          </Link>

          <div className="space-y-3 pt-8">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-teal-100">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Home Healthcare
            </p>
            <h1 className="text-3xl font-bold leading-tight">
              Safe clinical care brought directly to your doorstep.
            </h1>
            <p className="text-sm leading-relaxed text-teal-100/85">
              Patients request home nursing or physical therapy visits and compare
              applications from licensed practitioners. Providers manage visits,
              schedules, and credentials in one workspace.
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-5 text-xs text-teal-100/90">
          <p className="font-semibold text-white">Client Portal Authentication</p>
          <p>
            Single secure login automatically routes you to your dedicated Patient
            or Provider experience based on your verified role.
          </p>
        </div>
      </aside>

      <main className="flex flex-1 flex-col justify-between px-4 py-8 sm:px-8 lg:col-span-7">
        <div className="mx-auto flex w-full max-w-md items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <span className="text-sm font-bold text-teal-800 lg:hidden">
            Tabibi Go
          </span>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-8">{children}</div>

        <p className="text-center text-xs text-slate-400">
          Protected Tabibi Go Client Authentication
        </p>
      </main>
    </div>
  );
}
