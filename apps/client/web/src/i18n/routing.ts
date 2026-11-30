import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  // English URLs are prefix-free (/services), Arabic gets /ar prefix (/ar/services).
  // This preserves all existing English URLs exactly.
  localePrefix: "as-needed"
});

export type Locale = (typeof routing.locales)[number];
