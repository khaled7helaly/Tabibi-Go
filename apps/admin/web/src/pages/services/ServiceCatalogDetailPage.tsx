/**
 * src/pages/services/ServiceCatalogDetailPage.tsx
 * ------------------------------------------------------------------
 * GET /service-catalog/:id — everything about one catalog service: names and
 * descriptions, the professions, the practical-exam switch and its checklist,
 * requirements, duration options, price reference and the rating eligibility.
 * Owner/super-admin can edit (own page), activate and deactivate; a service is
 * never deleted, and a change only affects what happens from now on (existing
 * cards and requests stay).
 */

import { useState } from 'react'
import { useParams } from 'react-router'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { LoadErrorCard } from '@/components/data/list-helpers'
import { ConfirmDialog } from '@/components/providers/ConfirmDialog'
import { ActiveBadge } from '@/components/services/service-badges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  useActivateCatalogItemMutation,
  useDeactivateCatalogItemMutation,
  useGetCatalogItemQuery,
} from '@/features/services/servicesApi'
import { useAccess } from '@/hooks/useAccess'
import { apiErrorMessage } from '@/lib/apiError'
import { formatDateTime, formatEgp, formatNumber } from '@/lib/format'

export function ServiceCatalogDetailPage() {
  const { t, i18n } = useTranslation()
  const navigate = useVtNavigate()
  const { id = '' } = useParams()
  const { hasRole } = useAccess()
  const canEdit = hasRole(['owner', 'super-admin'])

  const { data: item, isLoading, isError, refetch } = useGetCatalogItemQuery(id)
  const [activateItem, { isLoading: activating }] = useActivateCatalogItemMutation()
  const [deactivateItem, { isLoading: deactivating }] = useDeactivateCatalogItemMutation()
  const busy = activating || deactivating

  const [confirm, setConfirm] = useState<'activate' | 'deactivate' | null>(null)

  const runConfirm = async () => {
    try {
      if (confirm === 'activate') {
        await activateItem(id).unwrap()
        notify.success(t('catalog.activated'))
      } else if (confirm === 'deactivate') {
        await deactivateItem(id).unwrap()
        notify.success(t('catalog.deactivated'))
      }
      setConfirm(null)
    } catch (error) {
      setConfirm(null)
      notify.error(apiErrorMessage(error, t('catalog.actionError')))
      void refetch()
    }
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">{t('catalog.detailTitle')}</h1>
        <LoadErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  if (isLoading || !item) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <Card>
          <CardContent className="p-6">
            <div className="h-64 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      </div>
    )
  }

  const localized = (nameAr: string, nameEn: string) => (i18n.language === 'ar' ? nameAr : nameEn)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{localized(item.nameAr, item.nameEn)}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <ActiveBadge active={item.isActive} />
            <span dir="ltr">{item.code}</span>
            <span>{formatDateTime(item.updatedAt)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => void navigate('/service-catalog')}>
            {t('catalog.backToCatalog')}
          </Button>
          {canEdit && (
            <>
              <Button variant="outline" onClick={() => void navigate(`/service-catalog/${item._id}/edit`)}>
                {t('catalog.editService')}
              </Button>
              {item.isActive ? (
                <Button variant="negative" disabled={busy} onClick={() => setConfirm('deactivate')}>
                  {t('catalog.deactivateAction')}
                </Button>
              ) : (
                <Button variant="positive" disabled={busy} onClick={() => setConfirm('activate')}>
                  {t('catalog.activateAction')}
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('catalog.namesTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-muted-foreground">{t('catalog.fieldNameAr')}</dt>
                <dd className="text-sm font-medium">{item.nameAr}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('catalog.fieldNameEn')}</dt>
                <dd className="text-sm font-medium" dir="ltr">
                  {item.nameEn}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('catalog.fieldDescriptionAr')}</dt>
                <dd className="text-sm">{item.descriptionAr || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('catalog.fieldDescriptionEn')}</dt>
                <dd className="text-sm" dir="ltr">
                  {item.descriptionEn || '—'}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">{t('catalog.professionsField')}</dt>
                <dd className="mt-1 flex flex-wrap gap-1">
                  {item.professions.map((profession) => (
                    <Badge key={profession.id} variant="outline">
                      {localized(profession.nameAr, profession.nameEn)}
                    </Badge>
                  ))}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('catalog.examTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm font-medium">
              {item.requiresPracticalExam ? t('catalog.examRequired') : t('catalog.examNotRequired')}
            </p>
            {(item.practicalChecklist ?? []).length > 0 && (
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">{t('catalog.checklistTitle')}</p>
                <ul className="list-disc space-y-1 ps-5 text-sm">
                  {(item.practicalChecklist ?? []).map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
            {(item.requirements ?? []).length > 0 && (
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">{t('catalog.requirementsTitle')}</p>
                <ul className="list-disc space-y-1 ps-5 text-sm">
                  {(item.requirements ?? []).map((line, index) => (
                    <li key={index}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
            {(item.durationOptions ?? []).length > 0 && (
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">{t('catalog.durationsTitle')}</p>
                <div className="flex flex-wrap gap-1">
                  {(item.durationOptions ?? []).map((minutes) => (
                    <Badge key={minutes} variant="outline">
                      {t('serviceCards.minutes', { count: formatNumber(minutes) })}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-muted-foreground">{t('catalog.priceTitle')}</dt>
                <dd className="text-sm font-medium">
                  {item.priceReference
                    ? `${formatEgp(item.priceReference.min)} – ${formatEgp(item.priceReference.max)}`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('catalog.eligibilityTitle')}</dt>
                <dd className="text-sm font-medium">
                  {item.eligibility
                    ? `${item.eligibility.minRating ?? 0} – ${item.eligibility.maxRating ?? 5}`
                    : '—'}
                </dd>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
        title={confirm === 'activate' ? t('catalog.activateTitle') : t('catalog.deactivateTitle')}
        body={confirm === 'activate' ? t('catalog.activateBody') : t('catalog.deactivateBody')}
        confirmLabel={confirm === 'activate' ? t('catalog.activateAction') : t('catalog.deactivateAction')}
        destructive={confirm === 'deactivate'}
        busy={busy}
        onConfirm={() => void runConfirm()}
      />
    </div>
  )
}
