import { BrandIntroduction, FinalCallToAction, HeroSection, LandingFooter, ProvidersSection, RecruitmentSection, ServicesSection, WhySection } from './LandingSections';
import { HowItWorks } from './HowItWorks';
import { LandingHeader } from './LandingHeader';

export function LandingPage({ copy, locale, videoSrc }) {
  const navigationLabels = {
    ...copy.nav,
    homeNursing: copy.categories[0],
    doctorVisits: copy.categories[1],
  };

  return (
    <div className="tg-page min-h-dvh overflow-clip bg-background font-sans text-content">
      <LandingHeader labels={navigationLabels} />
      <main id="main">
        <BrandIntroduction copy={copy.intro} />
        <HeroSection
          copy={copy.hero}
          searchCopy={{ ...copy.search, categoriesLabel: copy.search.categoriesLabel }}
          categories={copy.categories}
          videoSrc={videoSrc}
        />
        <ProvidersSection copy={copy.providers} locale={locale} imageAlt={copy.imageAlt} />
        <ServicesSection copy={copy.services} imageAlt={copy.imageAlt} />
        <HowItWorks copy={copy.timeline} locale={locale} />
        <WhySection copy={copy.why} />
        <RecruitmentSection copy={copy.recruitment} imageAlt={copy.imageAlt} />
        <FinalCallToAction copy={copy.finalCta} imageAlt={copy.imageAlt} />
      </main>
      <LandingFooter copy={copy.footer} links={navigationLabels} />
    </div>
  );
}
