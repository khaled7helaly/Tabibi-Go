'use client';

import { useEffect, useRef, useState } from 'react';
import { House, Search, UserRoundCheck } from 'lucide-react';

const STEP_ICONS = [Search, UserRoundCheck, House];

export function HowItWorks({ copy, locale }) {
  const timelineRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [visibleSteps, setVisibleSteps] = useState(() => new Set());
  const [activeStep, setActiveStep] = useState(0);
  const numberFormat = new Intl.NumberFormat(locale);

  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return undefined;

    const items = Array.from(timeline.querySelectorAll('[data-timeline-step]'));
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setVisibleSteps(new Set(items.map((_, index) => index)));
      setProgress(1);
      setActiveStep(items.length - 1);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = Number(entry.target.getAttribute('data-timeline-step'));
          setVisibleSteps((current) => new Set(current).add(index));
          setActiveStep((current) => Math.max(current, index));
        });
      },
      { threshold: 0.25, rootMargin: '0px 0px -12% 0px' },
    );

    items.forEach((item) => observer.observe(item));

    let frame = 0;
    const updateProgress = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const bounds = timeline.getBoundingClientRect();
        const activationPoint = window.innerHeight * 0.72;
        const range = Math.max(bounds.height, 1);
        const nextProgress = Math.min(1, Math.max(0, (activationPoint - bounds.top) / range));
        setProgress(nextProgress);
      });
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section id="how-it-works" className="tg-section tg-how-it-works py-20 md:py-16 max-md:py-12">
      <div className="tg-container">
        <div className="tg-section-heading tg-timeline-heading mb-14 flex max-w-2xl flex-col gap-3 max-md:mb-8 max-md:gap-2">
          <h2>{copy.title}</h2>
          <p>{copy.description}</p>
        </div>

        <div
          ref={timelineRef}
          className="tg-timeline relative"
          style={{ '--timeline-progress': progress }}
        >
          <div className="tg-timeline-track absolute inset-x-12 top-7 z-0 h-0.5 bg-line md:max-lg:top-4 md:max-lg:start-[15px] md:max-lg:end-auto md:max-lg:h-[calc(100%-16px)] md:max-lg:w-0.5 max-md:inset-y-0 max-md:start-[15px] max-md:end-auto max-md:h-full max-md:w-0.5" aria-hidden="true">
            <span />
          </div>
          <ol className="relative z-[1] m-0 grid list-none grid-cols-3 gap-8 p-0 md:max-lg:flex md:max-lg:flex-col md:max-lg:gap-8 md:max-lg:ps-10 max-md:gap-6 max-md:ps-10">
            {copy.items.map((step, index) => {
              const Icon = STEP_ICONS[index];
              const current = activeStep === index;
              return (
                <li
                  key={step.title}
                  data-timeline-step={index}
                  className={[
                    'tg-timeline-step relative flex min-w-0 flex-col gap-5 md:max-lg:gap-3 max-md:gap-2',
                    visibleSteps.has(index) ? 'is-visible' : '',
                    current ? 'is-active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div className="tg-step-marker-row flex min-h-14 items-center gap-4 md:max-lg:min-h-10 max-md:min-h-8">
                    <span className="tg-step-marker relative inline-flex size-14 shrink-0 items-center justify-center rounded-full border-4 border-surface bg-primary text-on-primary text-lg font-semibold [font-variant-numeric:tabular-nums] transition-[transform,box-shadow] duration-[240ms] ease-[cubic-bezier(0.2,0,0,1)] md:max-lg:absolute md:max-lg:start-[-40px] md:max-lg:size-8 md:max-lg:border-0 md:max-lg:text-sm" aria-label={copy.stepNumber.replace('{number}', numberFormat.format(index + 1))}>
                      {numberFormat.format(index + 1)}
                    </span>
                    <span className="tg-step-label rounded-full bg-primary-soft px-3 py-1 text-xs font-medium leading-4 text-primary max-lg:hidden">
                      {copy.step.replace('{number}', numberFormat.format(index + 1))}
                    </span>
                  </div>
                  <div className="tg-step-card flex min-h-[168px] flex-col items-start gap-3 rounded-xl border border-line bg-surface-secondary p-6 md:min-h-0 max-md:min-h-0 max-md:gap-2 max-md:p-4">
                    <Icon aria-hidden="true" className="text-primary" size={24} />
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
