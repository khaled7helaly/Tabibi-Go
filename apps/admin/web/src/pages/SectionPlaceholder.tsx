/**
 * src/pages/SectionPlaceholder.tsx
 * ------------------------------------------------------------------
 * Temporary page for a navigation section whose screens are being ported in a
 * later patch. It exists so every sidebar link lands somewhere honest instead of
 * bouncing to the dashboard through the catch-all route. Each placeholder is
 * replaced by its real feature pages one patch at a time.
 */

import { useTranslation } from 'react-i18next'

import { Card, CardContent } from '@/components/ui/card'

interface SectionPlaceholderProps {
  /** Translation key under `nav.*` for the section name. */
  titleKey: string
}

export function SectionPlaceholder({ titleKey }: SectionPlaceholderProps) {
  const { t } = useTranslation()
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t(`nav.${titleKey}`)}</h1>
      </div>
      <Card>
        <CardContent className="border-dashed p-12 text-center">
          <p className="text-sm text-muted-foreground">{t('placeholder.building')}</p>
        </CardContent>
      </Card>
    </div>
  )
}
