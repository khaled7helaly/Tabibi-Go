/**
 * src/pages/patients/VerificationsPage.tsx
 * ------------------------------------------------------------------
 * GET /patient-verifications — the identity review queue (oldest first, default
 * status pending). Rows open the decision screen. Pagination is server-side.
 */

import { useState } from 'react'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'

import { FilterTabs, LoadErrorCard, Pager, StatusBadge } from '@/components/data/list-helpers'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useGetVerificationsQuery } from '@/features/patients/patientsApi'
import { formatDateTime } from '@/lib/format'

const PAGE_SIZE = 20

const TABS = [
  { value: 'pending', labelKey: 'status.pending' },
  { value: 'verified', labelKey: 'status.verified' },
  { value: 'rejected', labelKey: 'status.rejected' },
  { value: 'all', labelKey: 'patients.filterAll' },
]

export function VerificationsPage() {
  const { t } = useTranslation()
  const navigate = useVtNavigate()
  const [status, setStatus] = useState<'pending' | 'verified' | 'rejected' | 'all'>('pending')
  const [page, setPage] = useState(1)

  const { data, isLoading, isError, refetch } = useGetVerificationsQuery({
    status,
    page,
    limit: PAGE_SIZE,
  })

  const changeFilter = (value: string) => {
    setStatus(value as typeof status)
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('verifications.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('verifications.description')}</p>
      </div>

      <FilterTabs tabs={TABS} value={status} onChange={changeFilter} label={t('verifications.filterLabel')} />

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
                  <TableHead>{t('verifications.colPatient')}</TableHead>
                  <TableHead>{t('patients.colGender')}</TableHead>
                  <TableHead>{t('verifications.colAge')}</TableHead>
                  <TableHead>{t('patients.colGovernorate')}</TableHead>
                  <TableHead>{t('verifications.colAttempts')}</TableHead>
                  <TableHead>{t('patients.colStatus')}</TableHead>
                  <TableHead>{t('verifications.colSubmitted')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                      {t('verifications.empty')}
                    </TableCell>
                  </TableRow>
                )}
                {data.items.map((row) => (
                  <TableRow
                    key={row.id}
                    tabIndex={0}
                    className="cursor-pointer"
                    onClick={() => void navigate(`/patient-verifications/${row.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        void navigate(`/patient-verifications/${row.id}`)
                      }
                    }}
                  >
                    <TableCell className="font-medium">{row.patient?.fullName ?? t('patients.unnamed')}</TableCell>
                    <TableCell>{row.patient?.gender ? t(`gender.${row.patient.gender}`) : '—'}</TableCell>
                    <TableCell>{row.patient?.age ?? '—'}</TableCell>
                    <TableCell>{row.patient?.governorate ?? '—'}</TableCell>
                    <TableCell>{row.totalSubmissions}</TableCell>
                    <TableCell>
                      <StatusBadge status={row.status} />
                    </TableCell>
                    <TableCell>{formatDateTime(row.createdAt)}</TableCell>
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
