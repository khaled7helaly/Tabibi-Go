import '../globals.css';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { tokens } from '@/components/ui/tokens';
import { pickMessages } from '@/i18n/pick-messages';
import { getDirection, routing } from '@/i18n/routing';
import { plexArabic } from '@/lib/fonts';
import { SITE_URL } from '@/lib/site';
import { cn } from '@/lib/utils/cn';
import AppProviders from '@/providers/AppProviders';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'common' });
  return {
    metadataBase: new URL(SITE_URL),
    title: { template: `%s | ${t('app.name')}`, default: t('app.name') },
    description: t('app.description'),
  };
}

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const dir = getDirection(locale);
  const messages = await getMessages();

  return (
    <html lang={locale} dir={dir} className={plexArabic.variable} suppressHydrationWarning>
      <body className={cn(plexArabic.className, tokens.page, tokens.text, 'antialiased')}>
        <NextIntlClientProvider locale={locale} messages={pickMessages(messages, ['common'])}>
          <AppProviders dir={dir}>{children}</AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
