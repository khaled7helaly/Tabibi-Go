/**
 * src/pages/services/ServiceCatalogPage.tsx
 * ------------------------------------------------------------------
 * GET /service-catalog — the catalog of services providers can ask to offer
 * (newest first). Filters: the active switch (all / active / inactive), a
 * profession (GET /professions), and a name-prefix search (Arabic or English).
 * Server-side pagination. Creating needs owner/super-admin (the server enforces
 * it; the button is hidden otherwise). Rows open the service's own page.
 */

import { useState } from 'react'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'

import { FilterTabs, LoadErrorCard, Pager } from '@/components/data/list-helpers'
import { ActiveBadge } from '@/components/services/service-badges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useGetProfessionsQuery } from '@/features/providers/providersApi'
import { useGetCatalogItemsQuery } from '@/features/services/servicesApi'
import { useAccess } from '@/hooks/useAccess'
import { formatEgp } from '@/lib/format'

const PAGE_SIZE = 20

const TABS = [
  { value: 'all', labelKey: 'patients.filterAll' },
  { value: 'true', labelKey: 'catalog.active' },
  { value: 'false', labelKey: 'catalog.inactive' },
]

export function ServiceCatalogPage() {
  const { t, i18n } = useTranslation()
  const navigate = useVtNavigate()
  const { hasRole } = useAccess()
  const canEdit = hasRole(['owner', 'super-admin'])
  const [isActive, setIsActive] = useState<'true' | 'false' | 'all'>('all')
  const [professionId, setProfessionId] = useState('all')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)

  const { data: professions } = useGetProfessionsQuery()
  const { data, isLoading, isError, refetch } = useGetCatalogItemsQuery({ isActive, professionId, q, page, limit: PAGE_SIZE })

  const localized = (nameAr: string, nameEn: string) => (i18n.language === 'ar' ? nameAr : nameEn)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t('catalog.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('catalog.description')}</p>
        </div>
        {canEdit && <Button onClick={() => void navigate('/service-catalog/new')}>{t('catalog.newService')}</Button>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterTabs
          tabs={TABS}
          value={isActive}
          onChange={(value) => {
            setIsActive(value as 'true' | 'false' | 'all')
            setPage(1)
          }}
          label={t('catalog.filterActive')}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={professionId}
            onValueChange={(value) => {
              setProfessionId(value)
              setPage(1)
            }}
          >
            <SelectTrigger className="w-52" aria-label={t('applications.professionLabel')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('applications.allProfessions')}</SelectItem>
              {(professions ?? []).map((profession) => (
                <SelectItem key={profession._id} value={profession._id}>
                  {i18n.language === 'ar' ? profession.nameAr : profession.nameEn}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            value={q}
            onChange={(event) => {
              setQ(event.target.value)
              setPage(1)
            }}
            placeholder={t('catalog.searchPlaceholder')}
            aria-label={t('catalog.searchLabel')}
            className="w-56"
            maxLength={50}
          />
        </div>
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
                  <TableHead>{t('catalog.colName')}</TableHead>
                  <TableHead>{t('catalog.colProfessions')}</TableHead>
                  <TableHead>{t('catalog.colExam')}</TableHead>
                  <TableHead>{t('catalog.colPrice')}</TableHead>
                  <TableHead>{t('patients.colStatus')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                      {t('catalog.empty')}
                    </TableCell>
                  </TableRow>
                )}
                {data.items.map((item) => (
                  <TableRow
                    key={item._id}
                    tabIndex={0}
                    className="cursor-pointer"
                    onClick={() => void navigate(`/service-catalog/${item._id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        void navigate(`/service-catalog/${item._id}`)
                      }
                    }}
                  >
                    <TableCell>
                      <span className="font-medium">{localized(item.nameAr, item.nameEn)}</span>
                      <span className="ms-2 text-xs text-muted-foreground" dir="ltr">
                        {item.code}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-wrap gap-1">
                        {item.professions.map((profession) => (
                          <Badge key={profession.id} variant="outline">
                            {localized(profession.nameAr, profession.nameEn)}
                          </Badge>
                        ))}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {item.requiresPracticalExam ? t('catalog.examRequired') : t('catalog.examNotRequired')}
                    </TableCell>
                    <TableCell className="text-sm">
                      {item.priceReference
                        ? `${formatEgp(item.priceReference.min)} – ${formatEgp(item.priceReference.max)}`
                        : '—'}
                    </TableCell>
                    <TableCell>
                      <ActiveBadge active={item.isActive} />
                    </TableCell>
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
