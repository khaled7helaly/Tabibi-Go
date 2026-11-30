"use client";

import React, { useEffect, useState } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  CalendarCheck,
  Bell,
  UserCircle,
  LogOut,
  Menu,
  X,
  HeartPulse,
  Search
} from "lucide-react";
import { useTranslations } from "next-intl";
import { PATIENT_NAV_ITEMS } from "@/config/navigation";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/Button";
import type { NotificationItem } from "@/types";

const NAV_ICONS: Record<string, React.ReactNode> = {
  "/patient/dashboard": <LayoutDashboard className="h-4 w-4" />,
  "/patient/requests": <ClipboardList className="h-4 w-4" />,
  "/patient/requests/new": <PlusCircle className="h-4 w-4" />,
  "/patient/bookings": <CalendarCheck className="h-4 w-4" />,
  "/patient/notifications": <Bell className="h-4 w-4" />,
  "/patient/profile": <UserCircle className="h-4 w-4" />
};

export function PatientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const t = useTranslations("PatientNav");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    apiRequest<NotificationItem[]>(API_ENDPOINTS.notifications.list, {
      params: { limit: 1 }
    })
      .then((res) => {
        if (active && typeof res.unreadCount === "number") {
          setUnreadCount(res.unreadCount);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Patient navigation">
      {PATIENT_NAV_ITEMS.map((item) => {
        const active =
          item.href === "/patient/requests"
            ? pathname === "/patient/requests" ||
              (pathname.startsWith("/patient/requests/") &&
                pathname !== "/patient/requests/new")
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-teal-50 text-teal-800 shadow-2xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            )}
          >
            <span className="flex items-center gap-3">
              <span className={active ? "text-teal-700" : "text-slate-400"}>
                {NAV_ICONS[item.href]}
              </span>
              <span>{t(item.i18nKey as Parameters<typeof t>[0])}</span>
            </span>
            {item.href === "/patient/notifications" && unreadCount > 0 ? (
              <span className="rounded-full bg-teal-700 px-2 py-0.5 text-xs font-semibold text-white">
                {unreadCount}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Patient Sidebar */}
      <aside className="hidden w-68 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
            <HeartPulse className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">Tabibi Go</p>
            <p className="text-[11px] font-medium text-teal-700">{t("portalLabel")}</p>
          </div>
        </div>

        {renderLinks()}

        <div className="border-t border-slate-100 p-4 space-y-3">
          <Link href="/services" className="block">
            <Button variant="outline" size="sm" className="w-full justify-start">
              <Search className="h-4 w-4 text-teal-700" />
              {t("browseServices")}
            </Button>
          </Link>
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="truncate text-xs font-medium text-slate-800">
              {user?.email}
            </p>
            <p className="text-[11px] text-slate-500">{t("patientAccount")}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            {t("signOut")}
          </Button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-50 flex bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="flex w-72 flex-col bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
                  <HeartPulse className="h-4 w-4" />
                </span>
                <span className="text-sm font-bold text-slate-900">{t("portalLabel")}</span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label={t("closeNav")}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(() => setSidebarOpen(false))}
            <div className="border-t border-slate-100 p-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="w-full justify-start text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                {t("signOut")}
              </Button>
            </div>
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t("openNav")}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              {t("workspaceLabel")}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/patient/notifications"
              className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label={t("notifications")}
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 ? (
                <span className="absolute top-1.5 end-1.5 h-2 w-2 rounded-full bg-teal-600" />
              ) : null}
            </Link>
            <Link href="/patient/requests/new">
              <Button size="sm">
                <PlusCircle className="h-4 w-4" />
                <span className="hidden sm:inline">{t("requestCare")}</span>
              </Button>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
