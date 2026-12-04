'use client';

import { useEffect, useRef, useState } from 'react';
import { Accessibility, ArrowRight, Heart, MapPin, Microscope, Search, Stethoscope } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { publicProfilePath } from '@/features/provider/lib/slug';
import { discoverLandingServices, getLandingCategories } from '../api/landing-api';

const CATEGORY_ICONS = [Heart, Stethoscope, Accessibility, Microscope];

function ArrowIcon() {
  return <ArrowRight aria-hidden="true" className="tg-arrow" size={18} />;
}

function providerProfilePath(provider) {
  return provider?.id ? publicProfilePath(provider) : null;
}

export function LandingSearch({ copy, fallbackCategories }) {
  const [service, setService] = useState('');
  const [city, setCity] = useState('');
  const [categories, setCategories] = useState(fallbackCategories);
  const [categoryState, setCategoryState] = useState('loading');
  const [searchState, setSearchState] = useState('idle');
  const [results, setResults] = useState([]);
  const searchController = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    getLandingCategories({ signal: controller.signal })
      .then((items) => {
        setCategories(items);
        setCategoryState(items.length ? 'ready' : 'empty');
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') setCategoryState('error');
      });

    return () => controller.abort();
  }, []);

  useEffect(() => () => searchController.current?.abort(), []);

  async function searchServices(event, selectedCategory = null, searchTerm = service) {
    event?.preventDefault();
    searchController.current?.abort();
    const controller = new AbortController();
    searchController.current = controller;
    setSearchState('loading');
    setResults([]);

    try {
      const items = await discoverLandingServices({
        search: searchTerm,
        city,
        categoryId: selectedCategory,
        signal: controller.signal,
      });
      setResults(items);
      setSearchState(items.length ? 'results' : 'empty');
    } catch (error) {
      if (error?.name !== 'AbortError') setSearchState('error');
    }
  }

  function chooseCategory(category) {
    setService(category.name);
    setCity('');
    searchServices(null, category.id, category.name);
  }

  return (
    <>
      <div id="search-services" className="tg-search-panel tg-container relative z-[4] -mt-14 rounded-2xl border border-line bg-surface p-6 shadow-md max-md:-mt-5 max-md:w-[calc(100%-32px)] max-md:p-4 md:max-lg:p-5">
        <form onSubmit={searchServices} className="tg-search-form grid grid-cols-[5fr_4fr_3fr] items-end gap-4 md:gap-3 lg:gap-4 max-md:grid-cols-1 max-md:gap-3">
          <label htmlFor="tg-service-search" className="tg-search-field flex min-w-0 flex-col gap-1.5 text-content text-sm font-medium leading-5 max-md:gap-1 max-md:text-xs max-md:leading-4">
            <span>{copy.serviceLabel}</span>
            <span className="tg-input-wrap relative flex items-center">
              <Search aria-hidden="true" className="pointer-events-none absolute start-3.5 text-content-muted max-md:hidden" size={20} />
              <input
                id="tg-service-search"
                name="service"
                type="search"
                value={service}
                onChange={(event) => setService(event.target.value)}
                placeholder={copy.servicePlaceholder}
                className="min-h-12 w-full min-w-0 rounded-lg border border-line-input bg-surface py-2.5 pe-4 ps-11 text-base text-content focus:border-line-focus max-md:min-h-11 max-md:ps-3"
              />
            </span>
          </label>
          <label htmlFor="tg-location-search" className="tg-search-field flex min-w-0 flex-col gap-1.5 text-content text-sm font-medium leading-5 max-md:gap-1 max-md:text-xs max-md:leading-4">
            <span>{copy.locationLabel}</span>
            <span className="tg-input-wrap relative flex items-center">
              <MapPin aria-hidden="true" className="pointer-events-none absolute start-3.5 text-content-muted max-md:hidden" size={20} />
              <input
                id="tg-location-search"
                name="location"
                type="text"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder={copy.locationPlaceholder}
                className="min-h-12 w-full min-w-0 rounded-lg border border-line-input bg-surface py-2.5 pe-4 ps-11 text-base text-content focus:border-line-focus max-md:min-h-11 max-md:ps-3"
              />
            </span>
          </label>
          <button type="submit" disabled={searchState === 'loading'} className="tg-button tg-button-primary tg-search-submit min-h-12 w-full px-4 max-md:min-h-11">
            <Search aria-hidden="true" size={20} />
            {searchState === 'loading' ? copy.loading : copy.submit}
            <ArrowIcon />
          </button>
        </form>

        <nav className="tg-shortcuts mt-5 grid grid-cols-4 gap-4 border-t border-line pt-5 md:max-lg:gap-3 max-md:mt-3 max-md:grid-cols-2 max-md:gap-[10px] max-md:pt-3" aria-label={copy.categoriesLabel}>
          {categories.map((category, index) => {
            const Icon = CATEGORY_ICONS[index % CATEGORY_ICONS.length];
            return (
              <button
                type="button"
                onClick={() => chooseCategory(category)}
                disabled={searchState === 'loading'}
                className="tg-shortcut flex min-h-16 min-w-0 items-center gap-3 rounded-xl border border-line bg-surface-secondary p-3 text-start text-[15px] font-semibold text-content transition-[border-color,transform] duration-[240ms] ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-0.5 hover:border-primary md:max-lg:gap-2 md:max-lg:p-2.5 md:max-lg:text-sm max-md:min-h-11 max-md:gap-2 max-md:p-2 max-md:text-xs max-md:leading-4"
                key={category.id ?? category.name}
              >
                <span className="tg-shortcut-icon flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary max-md:size-6 max-md:bg-transparent">
                  <Icon aria-hidden="true" className="max-md:size-[18px]" size={20} />
                </span>
                <span>{category.name}</span>
              </button>
            );
          })}
        </nav>
        {categoryState === 'error' ? <p className="mt-3 text-sm text-content-muted" role="status">{copy.categoriesError}</p> : null}
        {categoryState === 'empty' ? <p className="mt-3 text-sm text-content-muted" role="status">{copy.categoriesEmpty}</p> : null}

        {searchState !== 'idle' ? (
          <div className="mt-5 border-t border-line pt-5" aria-live="polite">
            {searchState === 'loading' ? <p role="status">{copy.loading}</p> : null}
            {searchState === 'error' ? <p role="alert">{copy.error}</p> : null}
            {searchState === 'empty' ? <p role="status">{copy.empty}</p> : null}
            {searchState === 'results' ? (
              <>
                <h3 className="mb-4 text-lg font-semibold">{copy.resultsTitle.replace('{count}', new Intl.NumberFormat().format(results.length))}</h3>
                <div className="tg-provider-grid grid grid-cols-2 items-stretch gap-4 md:max-lg:grid-cols-2 max-md:grid-cols-1">
                  {results.map((result) => {
                    const href = providerProfilePath(result.provider);
                    return (
                      <article className="tg-provider-card flex flex-col justify-between overflow-hidden rounded-xl border border-line bg-surface p-5" key={result.id}>
                        <div>
                          <h4>{result.title}</h4>
                          {result.description ? <p className="mt-2">{result.description}</p> : null}
                          {result.provider ? (
                            <p className="mt-3 text-sm text-content-muted">
                              {result.provider.fullName}
                              {result.provider.profession ? ` · ${result.provider.profession}` : ''}
                            </p>
                          ) : null}
                          {result.serviceAreas.length ? (
                            <p className="mt-2 text-sm text-content-muted">
                              {result.serviceAreas.map((area) => [area.city, area.governorate].filter(Boolean).join(', ')).filter(Boolean).join(' · ')}
                            </p>
                          ) : null}
                        </div>
                        {href ? (
                          <Link href={href} className="tg-text-link mt-4">
                            {copy.viewProvider}
                            <ArrowIcon />
                          </Link>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}
