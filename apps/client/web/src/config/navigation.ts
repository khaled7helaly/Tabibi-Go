export interface NavItem {
  label: string;
  href: string;
  description?: string;
  i18nKey: string;
}

export const PUBLIC_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/", i18nKey: "home" },
  { label: "Services", href: "/services", i18nKey: "services" },
  { label: "About", href: "/about", i18nKey: "about" },
  { label: "Contact", href: "/contact", i18nKey: "contact" }
];

export const PATIENT_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/patient/dashboard", description: "Care overview", i18nKey: "dashboard" },
  { label: "Service Requests", href: "/patient/requests", description: "Open requests & offers", i18nKey: "requests" },
  { label: "New Request", href: "/patient/requests/new", description: "Request a home visit", i18nKey: "newRequest" },
  { label: "Bookings", href: "/patient/bookings", description: "Scheduled care visits", i18nKey: "bookings" },
  { label: "Notifications", href: "/patient/notifications", description: "Alerts & updates", i18nKey: "notifications" },
  { label: "Profile", href: "/patient/profile", description: "Personal & health info", i18nKey: "profile" }
];

export const PROVIDER_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/provider/dashboard", description: "Practice overview", i18nKey: "dashboard" },
  { label: "Open Applications", href: "/provider/applications", description: "Requests & sent offers", i18nKey: "applications" },
  { label: "Bookings", href: "/provider/bookings", description: "Patient visits", i18nKey: "bookings" },
  { label: "Schedule", href: "/provider/schedule", description: "Availability & calendar", i18nKey: "schedule" },
  { label: "Services", href: "/provider/services", description: "Published & catalog access", i18nKey: "services" },
  { label: "Documents", href: "/provider/documents", description: "Credentials & onboarding", i18nKey: "documents" },
  { label: "Notifications", href: "/provider/notifications", description: "Alerts & updates", i18nKey: "notifications" },
  { label: "Profile", href: "/provider/profile", description: "Clinical profile", i18nKey: "profile" }
];
