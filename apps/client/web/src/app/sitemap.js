import { getPublicProviders } from '@/features/provider/api/provider-server';
import { publicProfilePath } from '@/features/provider/lib/slug';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/site';

export const revalidate = 3600;

const absolute = (path) => `${SITE_URL}${encodeURI(path)}`;

/** Home + every approved provider's public page in both languages. Merge with the project's sitemap if one exists. */
export default async function sitemap() {
  const home = {
    url: absolute(getPathname({ href: '/', locale: routing.defaultLocale })),
    alternates: { languages: { ...Object.fromEntries(routing.locales.map((locale) => [locale, absolute(getPathname({ href: '/', locale }))])), 'x-default': absolute(getPathname({ href: '/', locale: routing.defaultLocale })) } },
  };

  const providers = await getPublicProviders();
  const pages = providers.map((provider) => {
    const path = publicProfilePath(provider);
    return {
      url: absolute(getPathname({ href: path, locale: routing.defaultLocale })),
      lastModified: provider.updatedAt ?? undefined,
      changeFrequency: 'weekly',
      alternates: {
        languages: {
          ...Object.fromEntries(routing.locales.map((locale) => [locale, absolute(getPathname({ href: path, locale }))])),
          'x-default': absolute(getPathname({ href: path, locale: routing.defaultLocale })),
        },
      },
    };
  });

  return [home, ...pages];
}
