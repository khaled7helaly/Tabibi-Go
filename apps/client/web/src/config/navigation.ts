export interface NavItem {
  label: string;
  href: string;
  description?: string;
}

export const PUBLIC_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" }
];

export const PATIENT_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/patient/dashboard", description: "Care overview" },
  { label: "Service Requests", href: "/patient/requests", description: "Open requests & offers" },
  { label: "New Request", href: "/patient/requests/new", description: "Request a home visit" },
  { label: "Bookings", href: "/patient/bookings", description: "Scheduled care visits" },
  { label: "Notifications", href: "/patient/notifications", description: "Alerts & updates" },
  { label: "Profile", href: "/patient/profile", description: "Personal & health info" }
];

export const PROVIDER_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/provider/dashboard", description: "Practice overview" },
  { label: "Open Applications", href: "/provider/applications", description: "Requests & sent offers" },
  { label: "Bookings", href: "/provider/bookings", description: "Patient visits" },
  { label: "Schedule", href: "/provider/schedule", description: "Availability & calendar" },
  { label: "Services", href: "/provider/services", description: "Published & catalog access" },
  { label: "Documents", href: "/provider/documents", description: "Credentials & onboarding" },
  { label: "Notifications", href: "/provider/notifications", description: "Alerts & updates" },
  { label: "Profile", href: "/provider/profile", description: "Clinical profile" }
];
