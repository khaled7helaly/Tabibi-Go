import { redirect } from '@/i18n/navigation';
import { PATIENT_ROUTES } from '@/features/patient/constants/routes';

// /patient has no screen of its own: it opens the dashboard.
export default async function PatientIndexPage({ params }) {
  const { locale } = await params;
  redirect({ href: PATIENT_ROUTES.dashboard, locale });
}
