import '@/features/landing/styles/landing.css';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { accentArabic, accentLatin } from '@/lib/fonts';
import { LandingPage } from '@/features/landing/components/LandingPage';
import { LANDING_ASSETS } from '@/features/landing/content/assets';

async function getLandingCopy(locale) {
  const t = await getTranslations({ locale, namespace: 'landing' });
  const categories = t.raw('categories');
  const withPlaceholder = (value, token, name) => value.replace(token, `{${name}}`);
  const providers = t.raw('providers');
  const timeline = t.raw('timeline');

  return {
    nav: {
      mainNavigation: t('nav.mainNavigation'),
      home: t('nav.home'),
      services: t('nav.services'),
      howItWorks: t('nav.howItWorks'),
      about: t('nav.about'),
      provider: t('nav.provider'),
      login: t('nav.login'),
      getStarted: t('nav.getStarted'),
      dashboard: t('nav.dashboard'),
      profile: t('nav.profile'),
      logout: t('nav.logout'),
      loggingOut: t('nav.loggingOut'),
      checkingSession: t('nav.checkingSession'),
      sessionUnavailable: t('nav.sessionUnavailable'),
      retry: t('nav.retry'),
      menu: t('nav.menu'),
      closeMenu: t('nav.closeMenu'),
    },
    intro: {
      ariaLabel: t('intro.ariaLabel'),
      eyebrow: t('intro.eyebrow'),
      headline: t('intro.headline'),
      emphasis: t('intro.emphasis'),
      body: t('intro.body'),
      cta: t('intro.cta'),
    },
    hero: {
      ariaLabel: t('hero.ariaLabel'),
      title: t('hero.title'),
      body: t('hero.body'),
      findProvider: t('hero.findProvider'),
      exploreServices: t('hero.exploreServices'),
      imageAlt: t('hero.imageAlt'),
    },
    search: {
      categoriesLabel: t('search.categoriesLabel'),
      serviceLabel: t('search.serviceLabel'),
      servicePlaceholder: t('search.servicePlaceholder'),
      locationLabel: t('search.locationLabel'),
      locationPlaceholder: t('search.locationPlaceholder'),
      submit: t('search.submit'),
      loading: t('search.loading'),
      error: t('search.error'),
      empty: t('search.empty'),
      resultsTitle: t('search.resultsTitle'),
      viewProvider: t('search.viewProvider'),
      categoriesError: t('search.categoriesError'),
      categoriesEmpty: t('search.categoriesEmpty'),
    },
    categories,
    providers: {
      title: providers.title,
      description: providers.description,
      viewAll: providers.viewAll,
      verified: providers.verified,
      viewProfile: providers.viewProfile,
      bookNow: providers.bookNow,
      years: withPlaceholder(t('providers.years', { count: '__COUNT__' }), '__COUNT__', 'count'),
      reviewCount: withPlaceholder(t('providers.reviewCount', { count: '__COUNT__' }), '__COUNT__', 'count'),
      loading: t('providers.loading'),
      error: t('providers.error'),
      empty: t('providers.empty'),
      retry: t('providers.retry'),
    },
    services: {
      title: t('services.title'),
      description: t('services.description'),
      explore: t('services.explore'),
      items: t.raw('services.items'),
    },
    timeline: {
      title: timeline.title,
      description: timeline.description,
      step: withPlaceholder(t('timeline.step', { number: '__NUMBER__' }), '__NUMBER__', 'number'),
      stepNumber: withPlaceholder(t('timeline.step', { number: '__NUMBER__' }), '__NUMBER__', 'number'),
      items: timeline.items,
    },
    why: {
      eyebrow: t('why.eyebrow'),
      title: t('why.title'),
      description: t('why.description'),
      licensedValue: t('why.licensedValue'),
      licensedLabel: t('why.licensedLabel'),
      ratingValue: t('why.ratingValue'),
      ratingLabel: t('why.ratingLabel'),
      items: t.raw('why.items'),
    },
    recruitment: {
      eyebrow: t('recruitment.eyebrow'),
      title: t('recruitment.title'),
      description: t('recruitment.description'),
      points: t.raw('recruitment.points'),
      cta: t('recruitment.cta'),
    },
    finalCta: {
      title: t('finalCta.title'),
      description: t('finalCta.description'),
      cta: t('finalCta.cta'),
    },
    footer: {
      description: t('footer.description'),
      platform: t('footer.platform'),
      care: t('footer.care'),
      contact: t('footer.contact'),
      city: t('footer.city'),
      phone: t('footer.phone'),
      email: t('footer.email'),
      privacy: t('footer.privacy'),
      terms: t('footer.terms'),
      copyright: t('footer.copyright'),
    },
    imageAlt: t.raw('imageAlt'),
  };
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'landing' });
  return {
    title: t('meta.title'),
    description: t('meta.description'),
  };
}

export default async function HomePage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const copy = await getLandingCopy(locale);
  const videoSrc = process.env.NEXT_PUBLIC_LANDING_HERO_VIDEO_URL?.trim() || LANDING_ASSETS.heroVideo;

  return (
    <div className={`${accentArabic.variable} ${accentLatin.variable}`}>
      <LandingPage copy={copy} locale={locale} videoSrc={videoSrc} />
    </div>
  );
}
