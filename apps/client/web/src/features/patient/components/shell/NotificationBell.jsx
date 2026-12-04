'use client';

import { Bell } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { tokens } from '@/components/ui/tokens';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { PATIENT_ROUTES } from '../../constants/routes';
import { useMyNotifications } from '../../hooks/usePatientData';
import { patientTokens } from '../../styles/patient-tokens';

/** Round bell button. The small dot shows while there are unread notifications. */
export function NotificationBell({ className }) {
  const t = useTranslations('patient.nav');
  const { data } = useMyNotifications();
  const unread = data?.unreadCount ?? 0;

  return (
    <Link
      href={PATIENT_ROUTES.notifications}
      aria-label={unread > 0 ? t('unread', { count: unread }) : t('items.notifications')}
      className={cn(
        'relative inline-flex size-10 items-center justify-center rounded-full transition-colors',
        patientTokens.droplet,
        tokens.textMuted,
        tokens.focusRing,
        className,
      )}
    >
      <Bell aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
      {unread > 0 ? (
        <span aria-hidden="true" className={cn('absolute end-2 top-2 size-2 rounded-full', tokens.dotBrand)} />
      ) : null}
    </Link>
  );
}
