'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Suspense } from 'react';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { AUTH_ROUTES, HOME_ROUTES, ROLES } from '@/features/auth/constants';
import { useLogout } from '@/features/auth/hooks/useAuthMutations';
import { useMe } from '@/features/auth/hooks/useMe';
import { PROVIDER_ROUTES } from '@/features/provider/constants/routes';
import { Link } from '@/i18n/navigation';
import { Brand } from '@/features/provider/components/shell/Brand';

const NAV_ITEMS = [
  ['home', '#top'],
  ['services', '#services'],
  ['howItWorks', '#how-it-works'],
  ['about', '#why-tabibi'],
  ['provider', '#become-provider'],
];

export function LandingHeader({ labels }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const session = useMe();
  const logout = useLogout();

  function closeMenu() {
    setMenuOpen(false);
  }

  function renderSessionActions(isMobile = false) {
    const dashboardHref = session.data?.role === ROLES.PROVIDER ? HOME_ROUTES.providerDashboard : null;
    const profileHref = session.data?.role === ROLES.PROVIDER ? PROVIDER_ROUTES.profile : null;

    if (session.isError && !session.isFetching) {
      return (
        <button
          type="button"
          className="tg-start-button"
          aria-label={`${labels.sessionUnavailable} ${labels.retry}`}
          onClick={() => session.refetch()}
        >
          {labels.retry}
        </button>
      );
    }

    if (!session.data && (session.isPending || session.isFetching)) {
      return <span className="tg-auth-status max-md:hidden" role="status">{labels.checkingSession}</span>;
    }

    if (!session.data) {
      return (
        <>
          <Link className="tg-login-button" href={AUTH_ROUTES.login} onClick={isMobile ? closeMenu : undefined}>
            {labels.login}
          </Link>
          <Link className="tg-start-button" href={AUTH_ROUTES.register} onClick={isMobile ? closeMenu : undefined}>
            {labels.getStarted}
          </Link>
        </>
      );
    }

    return (
      <>
        {dashboardHref ? (
          <Link className="tg-login-button" href={dashboardHref} onClick={isMobile ? closeMenu : undefined}>
            {labels.dashboard}
          </Link>
        ) : null}
        {profileHref ? (
          <Link className="tg-login-button" href={profileHref} onClick={isMobile ? closeMenu : undefined}>
            {labels.profile}
          </Link>
        ) : null}
        <button
          type="button"
          className="tg-start-button rounded-lg"
          disabled={logout.isPending}
          onClick={() => {
            if (isMobile) closeMenu();
            logout.mutate();
          }}
        >
          {logout.isPending ? labels.loggingOut : labels.logout}
        </button>
      </>
    );
  }

  return (
    <header className="tg-header">
      <div className="tg-header-inner tg-container flex h-full items-center justify-between gap-5 max-md:w-[calc(100%-32px)] max-md:gap-2">
        <Brand href="/" className="tg-brand" />

        <nav className="tg-desktop-nav flex h-full items-center gap-7 max-lg:hidden" aria-label={labels.mainNavigation}>
          {NAV_ITEMS.map(([key, href], index) => (
            <a
              key={key}
              href={href}
              aria-current={index === 0 ? 'page' : undefined}
              className={index === 0 ? 'tg-nav-link is-current' : 'tg-nav-link'}
            >
              {labels[key]}
            </a>
          ))}
        </nav>

        <div className="tg-header-actions flex h-full items-center gap-[10px] max-md:gap-1.5">
          <Suspense fallback={null}>
            <LanguageSwitcher />
          </Suspense>
          <span className="tg-theme-toggle">
            <ThemeToggle />
          </span>
          {renderSessionActions()}
          <button
            type="button"
            className="tg-menu-button"
            aria-label={menuOpen ? labels.closeMenu : labels.menu}
            aria-expanded={menuOpen}
            aria-controls="tg-mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav id="tg-mobile-navigation" className="tg-mobile-nav absolute inset-x-0 top-full z-50 flex flex-col gap-1 border-b border-line bg-surface p-4 shadow-md md:px-6 lg:hidden" aria-label={labels.mainNavigation}>
          {NAV_ITEMS.map(([key, href], index) => (
            <a
              key={key}
              href={href}
              aria-current={index === 0 ? 'page' : undefined}
              className={[
                'tg-mobile-nav-link flex min-h-11 items-center rounded-lg px-3 text-content text-[15px] font-semibold md:text-base md:font-medium',
                index === 0 ? 'is-current bg-primary-soft text-primary' : '',
              ].filter(Boolean).join(' ')}
              onClick={closeMenu}
            >
              {labels[key]}
            </a>
          ))}
          <div className="tg-mobile-auth flex gap-2 pt-2">
            {renderSessionActions(true)}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
