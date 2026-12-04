'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck, Star, UserRound } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { publicProfilePath } from '@/features/provider/lib/slug';
import { photoSrc } from '@/features/provider/lib/photo';
import { getTopRatedProviders } from '../api/landing-api';
import { LandingImage } from './LandingImage';

export function LandingProviders({ copy, locale }) {
  const [retry, setRetry] = useState(0);
  const [providers, setProviders] = useState([]);
  const [state, setState] = useState('loading');
  const numberFormat = new Intl.NumberFormat(locale);
  const imageSizes = '(min-width: 1280px) 270px, (min-width: 768px) 45vw, 100vw';

  useEffect(() => {
    const controller = new AbortController();
    getTopRatedProviders({ signal: controller.signal })
      .then((items) => {
        setProviders(items);
        setState(items.length ? 'ready' : 'empty');
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') setState('error');
      });

    return () => controller.abort();
  }, [retry]);

  return (
    <section id="providers" className="tg-section tg-providers py-20 md:py-16 max-md:py-12">
      <div className="tg-container">
        <div className="tg-section-heading tg-section-heading-with-action mb-12 flex max-w-2xl flex-col gap-3 max-md:mb-6 max-md:gap-2 md:max-w-none md:flex-row md:items-end md:justify-between md:gap-6 max-md:flex-col max-md:items-start max-md:gap-4">
          <div className="max-w-2xl">
            <h2>{copy.title}</h2>
            <p>{copy.description}</p>
          </div>
          <a href="#providers" className="tg-button tg-button-outline">
            {copy.viewAll}
          </a>
        </div>

        {state === 'loading' ? <p role="status">{copy.loading}</p> : null}
        {state === 'error' ? (
          <div className="flex flex-wrap items-center gap-3" role="alert">
            <p>{copy.error}</p>
            <button
              type="button"
              className="tg-button tg-button-outline"
              onClick={() => {
                setState('loading');
                setRetry((value) => value + 1);
              }}
            >
              {copy.retry}
            </button>
          </div>
        ) : null}
        {state === 'empty' ? <p role="status">{copy.empty}</p> : null}

        {state === 'ready' ? (
          <div className="tg-provider-grid grid grid-cols-4 items-stretch gap-6 md:max-lg:grid-cols-2 max-md:grid-cols-1 max-md:gap-4">
            {providers.map((provider, index) => {
              const profilePath = publicProfilePath(provider);
              const photo = photoSrc(provider.photoUrl);
              return (
                <article className="tg-provider-card flex flex-col justify-between overflow-hidden rounded-xl border border-line bg-surface transition-[border-color,box-shadow,transform] duration-[240ms] ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md" key={provider.id}>
                  <div className="tg-provider-photo relative aspect-[4/3] overflow-hidden bg-surface-secondary">
                    {photo ? (
                      <LandingImage src={photo} alt={provider.fullName} sizes={imageSizes} />
                    ) : (
                      <span className="flex size-full items-center justify-center text-content-muted" aria-hidden="true">
                        <UserRound size={48} />
                      </span>
                    )}
                  </div>
                  <div className="tg-provider-details flex flex-col gap-3 p-5 max-md:gap-2 max-md:p-4">
                    <div className="tg-provider-meta">
                      <span className="tg-verified">
                        <ShieldCheck aria-hidden="true" size={14} />
                        {copy.verified}
                      </span>
                      <span className="tg-experience">
                        {copy.years.replace('{count}', numberFormat.format(provider.yearsOfExperience))}
                      </span>
                    </div>
                    <div>
                      <h3>{provider.fullName}</h3>
                      <p>{provider.profession}</p>
                    </div>
                    <p className="tg-rating">
                      <Star aria-hidden="true" size={16} fill="currentColor" />
                      <b dir="ltr">{Number(provider.ratingAvg).toFixed(1)}</b>
                      <span>{copy.reviewCount.replace('{count}', numberFormat.format(provider.ratingCount))}</span>
                    </p>
                  </div>
                  <footer className="tg-provider-footer px-5 pb-5 max-md:px-4 max-md:pb-4">
                    <Link className={`tg-button ${index === 0 ? 'tg-button-primary' : 'tg-button-outline'} w-full`} href={profilePath}>
                      {index % 2 === 0 ? copy.viewProfile : copy.bookNow}
                    </Link>
                  </footer>
                </article>
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
