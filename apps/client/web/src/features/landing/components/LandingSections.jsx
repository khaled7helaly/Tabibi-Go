import { Suspense } from 'react';
import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Heart,
  House,
  LockKeyhole,
  Search,
  ShieldCheck,
  UserRoundCheck,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { AUTH_ROUTES, INTENT_PROVIDER } from '@/features/auth/constants';
import { Brand } from '@/features/provider/components/shell/Brand';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { LANDING_ASSETS } from '../content/assets';
import { LandingImage } from './LandingImage';
import { LandingProviders } from './LandingProviders';
import { LandingSearch } from './LandingSearch';

const BENEFIT_ICONS = [ShieldCheck, House, CalendarDays, CreditCard, Heart, LockKeyhole];
const SERVICE_IMAGE_ALTS = ['nursing', 'doctor', 'physiotherapy', 'laboratory'];
const STEP_ICONS = [Search, UserRoundCheck, House];

function ArrowIcon({ className = '' }) {
  return <ArrowRight aria-hidden="true" className={`tg-arrow ${className}`} size={18} />;
}

export function BrandIntroduction({ copy }) {
  return (
    <section
      id="top"
      aria-label={copy.ariaLabel}
      className="tg-intro relative flex min-h-[480px] items-center overflow-hidden bg-background py-16 pb-20 md:min-h-0 md:py-14 md:pb-14 lg:py-16 lg:pb-20 max-md:min-h-0 max-md:py-10 max-md:pb-12"
    >
      <div className="tg-intro-grid tg-container grid grid-cols-12 items-center gap-6 max-md:grid-cols-1 max-md:gap-8">
        <div className="tg-intro-mosaic tg-intro-mosaic-start col-span-3 grid min-w-0 grid-cols-2 items-center gap-[14px] md:max-lg:col-span-5 md:max-lg:hidden max-md:hidden" aria-hidden="true">
          <span className="tg-mosaic-shape tg-mosaic-shape-a" />
          <span className="tg-mosaic-shape tg-mosaic-shape-b" />
          <div className="tg-mosaic-photo tg-mosaic-photo-large tg-float-c">
            <LandingImage src={LANDING_ASSETS.elderlyPatient} alt="" sizes="(min-width: 1280px) 260px, 25vw" />
          </div>
          <span className="tg-mosaic-shape tg-mosaic-shape-c" />
          <span className="tg-mosaic-shape tg-mosaic-shape-d">
            <span />
          </span>
        </div>

        <div className="tg-intro-copy z-[1] col-span-6 flex flex-col items-center gap-5 px-4 text-center md:max-lg:col-span-7 md:items-start md:px-0 md:text-start max-md:col-span-1 max-md:gap-4">
          <span className="tg-eyebrow">
            <span aria-hidden="true" />
            {copy.eyebrow}
          </span>
          <h1 className="tg-display">
            {copy.headline}{' '}
            <em className="tg-editorial">{copy.emphasis}</em>
          </h1>
          <p className="tg-lead">{copy.body}</p>
          <a className="tg-button tg-button-primary mt-2 max-md:mt-0 max-md:w-full" href="#services">
            {copy.cta}
            <ArrowDown aria-hidden="true" size={18} />
          </a>
        </div>

        <div className="tg-intro-mosaic tg-intro-mosaic-end col-span-3 grid min-w-0 grid-cols-2 items-center gap-[14px] md:max-lg:col-span-5 max-md:hidden" aria-hidden="true">
          <div className="tg-mosaic-photo tg-mosaic-photo-round tg-float-b">
            <LandingImage src={LANDING_ASSETS.doctorVisit} alt="" sizes="(min-width: 1280px) 120px, 12vw" />
          </div>
          <span className="tg-mosaic-shape tg-mosaic-shape-e" />
          <div className="tg-mosaic-photo tg-mosaic-photo-arch tg-float-c">
            <LandingImage src={LANDING_ASSETS.nurseVisit} alt="" sizes="(min-width: 1280px) 260px, 25vw" />
          </div>
          <span className="tg-mosaic-shape tg-mosaic-shape-f" />
          <span className="tg-mosaic-shape tg-mosaic-shape-g" />
        </div>

        <div className="tg-intro-mobile-mosaic hidden grid-cols-3 items-center gap-3 max-md:grid" aria-hidden="true">
          <div className="tg-mosaic-photo tg-mosaic-photo-mobile tg-float-c">
            <LandingImage src={LANDING_ASSETS.elderlyPatient} alt="" sizes="33vw" />
          </div>
          <div className="tg-mosaic-photo tg-mosaic-photo-mobile-round tg-float-a">
            <LandingImage src={LANDING_ASSETS.nurseVisit} alt="" sizes="33vw" />
          </div>
          <span className="tg-mosaic-shape tg-mosaic-shape-mobile" />
        </div>
      </div>
    </section>
  );
}

export function HeroSection({ copy, searchCopy, categories, videoSrc }) {
  return (
    <section aria-label={copy.ariaLabel} className="tg-hero-section bg-background pb-16 max-md:pb-12">
      <div className="tg-hero relative min-h-[580px] overflow-hidden bg-surface-sunken md:min-h-[440px] max-md:flex max-md:items-end">
        <LandingImage
          src={LANDING_ASSETS.hero}
          alt={copy.imageAlt}
          sizes="100vw"
          priority
          className="tg-hero-image"
        />
        {videoSrc ? (
          <video
            className="tg-hero-video"
            autoPlay
            muted
            loop
            playsInline
            poster={LANDING_ASSETS.hero}
            aria-hidden="true"
          >
            <source src={videoSrc} type="video/mp4" />
          </video>
        ) : null}
        <div className="tg-hero-scrim" aria-hidden="true" />
        <div className="tg-hero-content tg-container relative z-[3] flex min-h-[580px] items-center py-24 text-white md:min-h-[440px] md:py-16 max-md:items-end max-md:py-10">
          <div className="tg-hero-copy flex max-w-[576px] flex-col items-start gap-5 max-md:gap-4">
            <h2 className="tg-display">{copy.title}</h2>
            <p>{copy.body}</p>
            <div className="tg-hero-actions flex flex-wrap items-center gap-4 pt-2 max-md:w-full max-md:pt-0">
              <a className="tg-button tg-button-primary max-md:w-full" href="#providers">
                {copy.findProvider}
              </a>
              <a className="tg-button tg-button-outline-light max-md:hidden" href="#services">
                {copy.exploreServices}
              </a>
            </div>
          </div>
        </div>
      </div>

      <LandingSearch copy={searchCopy} fallbackCategories={categories} />
    </section>
  );
}

export function ProvidersSection({ copy, locale }) {
  return <LandingProviders copy={copy} locale={locale} />;
}

export function ServicesSection({ copy, imageAlt }) {
  return (
    <section id="services" className="tg-section tg-services py-20 md:py-16 max-md:py-12">
      <div className="tg-container">
        <div className="tg-section-heading mb-12 flex max-w-2xl flex-col gap-3 max-md:mb-6 max-md:gap-2">
          <h2>{copy.title}</h2>
          <p>{copy.description}</p>
        </div>
        <div className="tg-service-grid grid grid-cols-2 items-stretch gap-6 max-md:grid-cols-1 max-md:gap-4">
          {copy.items.map((service, index) => (
            <article className="tg-service-card overflow-hidden rounded-xl border border-line bg-surface transition-[border-color,box-shadow,transform] duration-[240ms] ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md" key={service.title}>
              <div className="tg-service-photo relative aspect-[16/10] overflow-hidden bg-surface-secondary">
                <LandingImage
                  src={LANDING_ASSETS.services[index]}
                  alt={imageAlt[SERVICE_IMAGE_ALTS[index]]}
                  sizes="(min-width: 1280px) 570px, (min-width: 768px) 46vw, 100vw"
                />
              </div>
              <div className="tg-service-details flex min-h-[184px] flex-col justify-between gap-4 p-6 max-md:min-h-0 max-md:gap-3 max-md:p-4">
                <div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                </div>
                <a href="#search-services" className="tg-text-link">
                  {copy.explore}
                  <ArrowIcon />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WhySection({ copy }) {
  return (
    <section id="why-tabibi" className="tg-section tg-why py-20 md:py-16 max-md:py-12">
      <div className="tg-container tg-why-grid grid grid-cols-12 items-start gap-8 md:max-lg:flex md:max-lg:flex-col max-md:gap-4">
        <div className="tg-why-intro col-span-5 flex flex-col gap-6 rounded-xl border border-line bg-surface p-8 md:w-full max-md:gap-4 max-md:p-6">
          <span className="tg-overline">{copy.eyebrow}</span>
          <h2>{copy.title}</h2>
          <p>{copy.description}</p>
          <div className="tg-trust-stats grid grid-cols-2 gap-4 border-t border-line pt-4">
            <div className="flex min-w-0 flex-col gap-1">
              <strong>{copy.licensedValue}</strong>
              <span>{copy.licensedLabel}</span>
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <strong>{copy.ratingValue}</strong>
              <span>{copy.ratingLabel}</span>
            </div>
          </div>
        </div>

        <div className="tg-benefit-grid col-span-7 grid grid-cols-2 gap-5 md:max-lg:w-full max-md:grid-cols-1 max-md:gap-3">
          {copy.items.map((benefit, index) => {
            const Icon = BENEFIT_ICONS[index];
            return (
              <article className="tg-benefit-card flex min-h-[180px] flex-col items-start gap-2.5 rounded-xl border border-line bg-surface p-6 max-md:min-h-0 max-md:gap-2 max-md:p-5" key={benefit.title}>
                <Icon aria-hidden="true" size={24} />
                <h3>{benefit.title}</h3>
                <p>{benefit.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function RecruitmentSection({ copy, imageAlt }) {
  const providerHref = { pathname: AUTH_ROUTES.register, query: { intent: INTENT_PROVIDER } };

  return (
    <section id="become-provider" className="tg-section tg-recruitment py-20 md:py-16 max-md:py-12">
      <div className="tg-container">
        <div className="tg-recruitment-panel grid grid-cols-12 items-center gap-8 rounded-[18px] border border-line bg-primary-soft p-10 md:max-lg:p-8 max-md:flex max-md:flex-col max-md:items-stretch max-md:gap-6 max-md:p-6">
          <div className="tg-recruitment-copy col-span-6 flex flex-col items-start gap-5 max-md:gap-4">
            <span className="tg-recruitment-badge">
              <CheckCircle2 aria-hidden="true" size={16} />
              {copy.eyebrow}
            </span>
            <h2>{copy.title}</h2>
            <p>{copy.description}</p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 p-0">
              {copy.points.map((point) => (
                <li className="inline-flex items-center gap-2 text-sm leading-5" key={point}>
                  <CheckCircle2 aria-hidden="true" size={18} />
                  {point}
                </li>
              ))}
            </ul>
            <Link href={providerHref} className="tg-button tg-button-primary max-md:w-full">
              {copy.cta}
              <ArrowIcon />
            </Link>
          </div>
          <div className="tg-recruitment-photo relative col-span-6 aspect-[4/3] w-full overflow-hidden rounded-tl-[100%] rounded-tr-2xl rounded-br-2xl rounded-bl-2xl border border-line bg-surface-secondary shadow-sm">
            <LandingImage
              src={LANDING_ASSETS.recruitment}
              alt={imageAlt.recruitment}
              sizes="(min-width: 1280px) 560px, (min-width: 768px) 48vw, 100vw"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function FinalCallToAction({ copy, imageAlt }) {
  return (
    <section className="tg-section tg-final-cta py-20 md:py-16 max-md:py-12">
      <div className="tg-container">
        <div className="tg-final-panel relative grid grid-cols-12 items-center gap-8 overflow-hidden rounded-[18px] border border-primary bg-primary p-12 text-on-primary max-md:flex max-md:flex-col max-md:items-stretch max-md:gap-6 max-md:p-6">
          <div className="tg-final-copy relative z-[1] col-span-7 flex flex-col items-start gap-5">
            <h2>{copy.title}</h2>
            <p>{copy.description}</p>
            <a href="#providers" className="tg-button tg-button-light max-md:w-full max-md:px-3">
              {copy.cta}
              <ArrowIcon />
            </a>
          </div>
          <div className="tg-final-photo relative col-span-5 aspect-[4/3] w-full overflow-hidden rounded-tl-[100%] rounded-tr-2xl rounded-br-[100%] rounded-bl-2xl border border-white/20 bg-surface-secondary">
            <LandingImage
              src={LANDING_ASSETS.familyCare}
              alt={imageAlt.familyCare}
              sizes="(min-width: 1280px) 450px, (min-width: 768px) 42vw, 100vw"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingFooter({ copy, links }) {
  return (
    <footer className="tg-footer border-t border-line bg-surface py-16 pb-8 max-md:py-10 max-md:pb-6">
      <div className="tg-container">
        <div className="tg-footer-grid grid grid-cols-[4fr_2fr_3fr_3fr] gap-8 border-b border-line pb-12 md:max-lg:grid-cols-[2fr_1fr_1.5fr_1.5fr] md:max-lg:gap-5 max-md:grid-cols-2 max-md:gap-x-4 max-md:gap-y-6 max-md:pb-6">
          <div className="tg-footer-brand col-span-full flex min-w-0 flex-col items-start gap-4 md:col-span-1 max-md:col-span-full">
            <Brand href="/" className="tg-brand" />
            <p className="max-md:max-w-full">{copy.description}</p>
          </div>
          <div className="tg-footer-column flex min-w-0 flex-col items-start gap-1">
            <h2>{copy.platform}</h2>
            <a href="#top">{links.home}</a>
            <a href="#services">{links.services}</a>
            <a href="#how-it-works">{links.howItWorks}</a>
            <a href="#why-tabibi">{links.about}</a>
          </div>
          <div className="tg-footer-column flex min-w-0 flex-col items-start gap-1">
            <h2>{copy.care}</h2>
            <a href="#services">{links.homeNursing}</a>
            <a href="#services">{links.doctorVisits}</a>
            <a href="#become-provider">{links.provider}</a>
            <Link href={AUTH_ROUTES.login}>{links.login}</Link>
          </div>
          <div className="tg-footer-column tg-footer-contact flex min-w-0 flex-col items-start gap-1">
            <h2>{copy.contact}</h2>
            <p>{copy.city}</p>
            <a dir="ltr" href={`tel:${copy.phone.replace(/\s/g, '')}`}>{copy.phone}</a>
            <a href={`mailto:${copy.email}`}>{copy.email}</a>
            <Suspense fallback={<span className="tg-footer-settings mt-2 flex items-center gap-1" aria-hidden="true" />}>
              <div className="tg-footer-settings mt-2 flex items-center gap-1">
                <LanguageSwitcher />
                <ThemeToggle />
              </div>
            </Suspense>
          </div>
        </div>
        <div className="tg-footer-bottom flex items-center justify-between gap-6 pt-6 text-xs leading-4 text-content-muted max-md:flex-col max-md:items-start max-md:gap-2 max-md:pt-4">
          <p>{copy.copyright}</p>
          <div className="flex items-center gap-6 max-md:flex-wrap max-md:gap-x-5 max-md:gap-y-2">
            <a href="#privacy">{copy.privacy}</a>
            <a href="#terms">{copy.terms}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
