/**
 * src/pages/services/ServiceAccessesPage.tsx
 * ------------------------------------------------------------------
 * GET /service-accesses — the queue of providers asking to offer catalog
 * services. The default filter is "open" (requested + in_assessment, oldest
 * request first); decided statuses are history (last change first). Filter by
 * catalog service (GET /service-catalog), server-side pagination. Rows open
 * the review screen.
 */

import { useState } from 'react'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'

import { FilterTabs, LoadErrorCard, Pager } from '@/components/data/list-helpers'
import { AccessStatusBadge } from '@/components/services/service-badges'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useGetCatalogItemsQuery, useGetServiceAccessesQuery, type AccessStatus } from '@/features/services/servicesApi'
import { formatDateTime } from '@/lib/format'

const PAGE_SIZE = 20

const TABS = [
  { value: 'open', labelKey: 'serviceAccess.open' },
  { value: 'requested', labelKey: 'accessStatus.requested' },
  { value: 'in_assessment', labelKey: 'accessStatus.in_assessment' },
  { value: 'approved', labelKey: 'accessStatus.approved' },
  { value: 'rejected', labelKey: 'accessStatus.rejected' },
  { value: 'revoked', labelKey: 'accessStatus.revoked' },
  { value: 'all', labelKey: 'patients.filterAll' },
]

export function ServiceAccessesPage() {
  const { t, i18n } = useTranslation()
  const navigate = useVtNavigate()
  const [status, setStatus] = useState<AccessStatus | 'open' | 'all'>('open')
  const [catalogId, setCatalogId] = useState('all')
  const [page, setPage] = useState(1)

  // The filter dropdown lists every catalog service (cap is 100 per page)
  const { data: catalog } = useGetCatalogItemsQuery({ isActive: 'all', page: 1, limit: 100 })
  const { data, isLoading, isError, refetch } = useGetServiceAccessesQuery({ status, catalogId, page, limit: PAGE_SIZE })

  const localized = (nameAr: string, nameEn: string) => (i18n.language === 'ar' ? nameAr : nameEn)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('serviceAccess.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('serviceAccess.description')}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterTabs
          tabs={TABS}
          value={status}
          onChange={(value) => {
            setStatus(value as AccessStatus | 'open' | 'all')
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
                {localized(item.nameAr, item.nameEn)}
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
                  <TableHead>{t('serviceAccess.colProvider')}</TableHead>
                  <TableHead>{t('serviceAccess.colService')}</TableHead>
                  <TableHead>{t('patients.colStatus')}</TableHead>
                  <TableHead>{t('serviceAccess.colExam')}</TableHead>
                  <TableHead>{t('serviceAccess.colRequested')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                      {t('serviceAccess.empty')}
                    </TableCell>
                  </TableRow>
                )}
                {data.items.map((access) => (
                  <TableRow
                    key={access.id}
                    tabIndex={0}
                    className="cursor-pointer"
                    onClick={() => void navigate(`/service-accesses/${access.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        void navigate(`/service-accesses/${access.id}`)
                      }
                    }}
                  >
                    <TableCell className="font-medium">{access.provider?.fullName ?? t('patients.unnamed')}</TableCell>
                    <TableCell>
                      {access.catalog ? (
                        <>
                          <span>{localized(access.catalog.nameAr, access.catalog.nameEn)}</span>
                          <span className="ms-2 text-xs text-muted-foreground" dir="ltr">
                            {access.catalog.code}
                          </span>
                        </>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>
                      <AccessStatusBadge status={access.status} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {access.latestExam
                        ? `${t(`assessment.status.${access.latestExam.status}`)} · ${formatDateTime(access.latestExam.scheduledAt)}`
                        : '—'}
                    </TableCell>
                    <TableCell>{formatDateTime(access.requestedAt)}</TableCell>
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
