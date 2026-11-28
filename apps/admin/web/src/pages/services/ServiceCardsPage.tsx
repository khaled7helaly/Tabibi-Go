/**
 * src/pages/services/ServiceCardsPage.tsx
 * ------------------------------------------------------------------
 * GET /service-cards — the read-only card monitor (newest first). The provider
 * edits and publishes the card in the Client app; the Admin API only creates
 * the draft (approve) and unpublishes it (revoke), so this screen has no
 * actions. Filter by status and catalog service, server-side pagination.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { FilterTabs, LoadErrorCard, Pager } from '@/components/data/list-helpers'
import { CardStatusBadge } from '@/components/services/service-badges'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useGetCatalogItemsQuery, useGetServiceCardsQuery, type CardStatus } from '@/features/services/servicesApi'
import { formatDateTime, formatEgp, formatNumber } from '@/lib/format'

const PAGE_SIZE = 20

const TABS = [
  { value: 'all', labelKey: 'patients.filterAll' },
  { value: 'draft', labelKey: 'serviceCards.status.draft' },
  { value: 'published', labelKey: 'serviceCards.status.published' },
  { value: 'unpublished', labelKey: 'serviceCards.status.unpublished' },
]

export function ServiceCardsPage() {
  const { t, i18n } = useTranslation()
  const [status, setStatus] = useState<CardStatus | 'all'>('all')
  const [catalogId, setCatalogId] = useState('all')
  const [page, setPage] = useState(1)

  const { data: catalog } = useGetCatalogItemsQuery({ isActive: 'all', page: 1, limit: 100 })
  const { data, isLoading, isError, refetch } = useGetServiceCardsQuery({ status, catalogId, page, limit: PAGE_SIZE })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('serviceCards.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('serviceCards.description')}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterTabs
          tabs={TABS}
          value={status}
          onChange={(value) => {
            setStatus(value as CardStatus | 'all')
            setPage(1)
          }}
          label={t('verifications.filterLabel')}
        />
        <Select
          value={catalogId}
          onValueChange={(value) => {
            setCatalogId(value)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-56" aria-label={t('serviceAccess.catalogFilter')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('serviceAccess.allServices')}</SelectItem>
            {(catalog?.items ?? []).map((item) => (
              <SelectItem key={item._id} value={item._id}>
                {i18n.language === 'ar' ? item.nameAr : item.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isError && <LoadErrorCard onRetry={() => void refetch()} />}

      {isLoading && (
        <Card aria-busy="true">
          <CardContent className="p-6">
            <div className="h-40 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      )}

      {data && (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('serviceCards.colTitle')}</TableHead>
                  <TableHead>{t('serviceAccess.colProvider')}</TableHead>
                  <TableHead>{t('serviceCards.colService')}</TableHead>
                  <TableHead>{t('patients.colStatus')}</TableHead>
                  <TableHead>{t('serviceCards.colPrice')}</TableHead>
                  <TableHead>{t('serviceCards.colDuration')}</TableHead>
                  <TableHead>{t('serviceCards.colPublished')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                      {t('serviceCards.empty')}
                    </TableCell>
                  </TableRow>
                )}
                {data.items.map((card) => (
                  <TableRow key={card.id}>
                    <TableCell className="font-medium">
                      {i18n.language === 'ar' ? card.titleAr : card.titleEn}
                    </TableCell>
                    <TableCell>{card.provider?.fullName ?? '—'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground" dir="ltr">
                      {card.catalog?.code ?? '—'}
                    </TableCell>
                    <TableCell>
                      <CardStatusBadge status={card.status} />
                    </TableCell>
                    <TableCell className="text-sm">{formatEgp(card.price)}</TableCell>
                    <TableCell className="text-sm">
                      {card.durationMinutes ? t('serviceCards.minutes', { count: formatNumber(card.durationMinutes) }) : '—'}
                    </TableCell>
                    <TableCell className="text-sm">{card.publishedAt ? formatDateTime(card.publishedAt) : '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <Pager page={data.page} limit={PAGE_SIZE} total={data.total} onPage={setPage} />
        </>
      )}
    </div>
  )
}
