'use client';

import { useTranslations } from 'next-intl';
import { serviceState } from '../../lib/service-state';
import { StatusBadge } from '../common/StatusBadge';

export function ServiceStatus({ service, className }) {
  const t = useTranslations('provider.services.state');
  const state = serviceState(service);
  return (
    <StatusBadge tone={state.tone} className={className}>
      {t(state.key)}
    </StatusBadge>
  );
}
