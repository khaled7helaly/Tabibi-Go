import { useTranslations } from 'next-intl';
import { tokens } from '@/components/ui/tokens';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { PATIENT_ROUTES } from '../../constants/routes';
import { patientTokens } from '../../styles/patient-tokens';

// The real Tabibi Go wordmark from the admin. Dark teal one on light screens, mint one on dark screens.
const WORDMARK_DARK_TEAL = '/images/brand/tabibigo-wordmark-teal.png';
const WORDMARK_MINT = '/images/brand/tabibigo-wordmark.png';
// The collapsed "t": the first letter of the wordmark, cut out of the same image.
const LETTER_DARK_TEAL = '/images/brand/tabibigo-t-teal.png';
const LETTER_MINT = '/images/brand/tabibigo-t.png';

/**
 * Tabibi Go logo, a link to the dashboard. The full wordmark when there is room, and only the "t" (`compact`)
 * in the narrow sidebar. The "t" is cut out of the same wordmark image.
 */
export function PatientBrand({ compact = false, href = PATIENT_ROUTES.dashboard, className }) {
  const t = useTranslations('common.app');
  return (
    <Link
      href={href}
      aria-label={t('name')}
      className={cn('pt-fade inline-flex items-center rounded-full', tokens.text, tokens.focusRing, className)}
    >
      {compact ? (
        <span aria-hidden="true" className={cn('flex size-9 items-center justify-center rounded-full', patientTokens.droplet, 'pt-brand-flat')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LETTER_DARK_TEAL} alt="" width="17" height="34" className="pt-wm-light h-[28px] w-auto" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LETTER_MINT} alt="" width="17" height="34" className="pt-wm-dark h-[28px] w-auto" />
        </span>
      ) : (
        <span aria-hidden="true" className="flex h-11 items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={WORDMARK_DARK_TEAL} alt="" width="129" height="28" className="pt-wm-light h-7 w-auto" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={WORDMARK_MINT} alt="" width="129" height="28" className="pt-wm-dark h-7 w-auto" />
        </span>
      )}
    </Link>
  );
}
