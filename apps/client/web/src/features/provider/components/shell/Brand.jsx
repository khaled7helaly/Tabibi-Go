import { useTranslations } from 'next-intl';
import { tokens } from '@/components/ui/tokens';
import { Logomark } from '@/features/auth/components/Logomark';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { PROVIDER_ROUTES } from '../../constants/routes';

/** Logomark + name. `compact` keeps only the mark (collapsed sidebar). */
export function Brand({ compact = false, href = PROVIDER_ROUTES.home, className }) {
  const t = useTranslations('common.app');
  return (
    <Link
      href={href}
      aria-label={compact ? t('name') : undefined}
      className={cn('inline-flex h-10 items-center gap-2.5 rounded-lg', tokens.text, tokens.focusRing, className)}
    >
      <span aria-hidden="true" className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', tokens.inkButton)}>
        <Logomark className="h-4 w-auto" />
      </span>
      {compact ? null : <span className="text-base leading-6 font-semibold whitespace-nowrap">{t('name')}</span>}
    </Link>
  );
}
