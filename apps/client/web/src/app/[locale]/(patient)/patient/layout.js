import { setRequestLocale } from 'next-intl/server';
import { AUTH_ROUTES, HOME_ROUTES, ROLES } from '@/features/auth/constants';
import { getServerSession } from '@/features/auth/services/auth-server';
import { SessionUnavailable } from '@/features/patient/components/shell/SessionUnavailable';
import { PatientShell } from '@/features/patient/components/shell/PatientShell';
import { PATIENT_ROUTES } from '@/features/patient/constants/routes';
import { redirect } from '@/i18n/navigation';
import arCommon from '@/messages/ar/common.json';
import arPatient from '@/messages/ar/patient.json';
import enCommon from '@/messages/en/common.json';
import enPatient from '@/messages/en/patient.json';

// Both languages go to the page, so the language switch is instant and in place (like the admin).
const BUNDLES = {
  ar: { common: arCommon, patient: arPatient },
  en: { common: enCommon, patient: enPatient },
};

// Private workspace: never indexed.
export const metadata = {
  robots: { index: false, follow: false },
};

/**
 * Guard + shell for /patient/*. The session is checked against the Client API (the API still authorizes
 * every call): no session goes to sign-in, a provider goes to the provider home, no role yet goes to the role step.
 *
 * PatientLocaleProvider is NOT rendered here. It lives inside PatientShell (a Client Component) so
 * that LocaleSwitchContext is available to both the shell's own children and to page content passed
 * via {children}. See PatientShell for the full explanation.
 */
export default async function PatientLayout({ children, params }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { state, user } = await getServerSession();
  // The API could not be reached (timeout, 429, 5xx): the session may be fine, so show a retry screen, not sign-in.
  if (state === 'unavailable') return <SessionUnavailable locale={locale} />;
  if (!user) {
    redirect({ href: { pathname: AUTH_ROUTES.login, query: { returnTo: PATIENT_ROUTES.dashboard } }, locale });
  }
  if (user.role !== ROLES.PATIENT) {
    redirect({ href: user.role ? HOME_ROUTES.providerDashboard : AUTH_ROUTES.role, locale });
  }

  return (
    <PatientShell
      user={{ id: user.id, fullName: user.fullName, email: user.email }}
      initialLocale={locale}
      bundles={BUNDLES}
    >
      {children}
    </PatientShell>
  );
}
