'use client';

import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { tokens } from '@/components/ui/tokens';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { Logomark } from './Logomark';

export function AuthHeader() {
  const t = useTranslations('common');

  return (
    <header className="flex h-16 shrink-0 items-center justify-between px-6 sm:px-8 lg:h-20">
      <Link href="/" className={cn('flex items-center gap-2 rounded-md', tokens.focusRing)}>
        <Logomark className={cn('h-6 w-5', tokens.textBrand)} />
        <span className={cn('text-base leading-6 font-semibold', tokens.text)}>{t('app.name')}</span>
      </Link>
      <div className="flex items-center gap-1">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>
    </header>
  );
}
