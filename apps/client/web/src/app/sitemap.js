import { getPublicProviders } from '@/features/provider/api/provider-server';
import { publicProfilePath } from '@/features/provider/lib/slug';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/site';
import { apiRequest } from '@/lib/api/client';

export const revalidate = 3600;

const absolute = (path) => `${SITE_URL}${encodeURI(path)}`;

/** Fetch published services from the catalog API */
async function getPublishedServices() {
  try {
    const res = await apiRequest('/catalog/services?limit=10000');
    return res?.data?.services ?? [];
  } catch {
    return [];
  }
}

/** Home + services + providers page + every approved provider's public page in both languages. */
export default async function sitemap() {
  const home = {
    url: absolute(getPathname({ href: '/', locale: routing.defaultLocale })),
    alternates: { languages: Object.fromEntries(routing.locales.map((locale) => [locale, absolute(getPathname({ href: '/', locale }))])) },
  };

  // Services listing page
  const servicesPage = {
    url: absolute(getPathname({ href: '/services', locale: routing.defaultLocale })),
    changeFrequency: 'daily',
    alternates: { languages: Object.fromEntries(routing.locales.map((locale) => [locale, absolute(getPathname({ href: '/services', locale }))])) },
  };

  // Providers search page
  const providersPage = {
    url: absolute(getPathname({ href: '/providers', locale: routing.defaultLocale })),
    changeFrequency: 'weekly',
    alternates: { languages: Object.fromEntries(routing.locales.map((locale) => [locale, absolute(getPathname({ href: '/providers', locale }))])) },
  };

  // Individual service pages
  const services = await getPublishedServices();
  const servicePages = services.map((service) => ({
    url: absolute(getPathname({ href: `/services/${service.id}`, locale: routing.defaultLocale })),
    lastModified: service.updatedAt ?? undefined,
    changeFrequency: 'weekly',
    alternates: {
      languages: Object.fromEntries(routing.locales.map((locale) => [locale, absolute(getPathname({ href: `/services/${service.id}`, locale }))])),
    },
  }));

  // Individual provider pages
  const providers = await getPublicProviders();
  const providerPages = providers.map((provider) => {
    const path = publicProfilePath(provider);
    return {
      url: absolute(getPathname({ href: path, locale: routing.defaultLocale })),
      lastModified: provider.updatedAt ?? undefined,
      changeFrequency: 'weekly',
      alternates: {
        languages: Object.fromEntries(routing.locales.map((locale) => [locale, absolute(getPathname({ href: path, locale }))])),
      },
    };
  });

  return [home, servicesPage, providersPage, ...servicePages, ...providerPages];
}
