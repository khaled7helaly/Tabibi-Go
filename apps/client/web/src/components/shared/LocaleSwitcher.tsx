"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter, usePathname } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

export function LocaleSwitcher() {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  function handleChange(next: Locale) {
    router.replace(pathname, { locale: next });
  }

  return (
    <div role="group" className="flex items-center gap-1" aria-label={t("label")}>
      {routing.locales.map((loc) => (
        <button
          key={loc}
          onClick={() => handleChange(loc as Locale)}
          disabled={loc === locale}
          aria-current={loc === locale ? "true" : undefined}
          className="rounded px-2 py-1 text-sm transition-colors
            hover:bg-surface-raised disabled:cursor-default
            disabled:font-semibold disabled:text-content-primary
            enabled:text-content-secondary
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-1"
        >
          {t(loc)}
        </button>
      ))}
    </div>
  );
}
