import '@/features/provider/styles/provider.css';
import { setRequestLocale } from 'next-intl/server';
import { accentArabic, accentLatin } from '@/lib/fonts';
import { cn } from '@/lib/utils/cn';

/** Public pages (indexed). Static and cached: no cookies or session reads in this segment. */
export default async function PublicLayout({ children, params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <div className={cn(accentArabic.variable, accentLatin.variable, 'min-h-dvh')}>{children}</div>;
}
