/**
 * src/pages/patients/PatientsPage.tsx
 * ------------------------------------------------------------------
 * GET /patients — read-only patient list (newest first), filtered by identity
 * status. Pagination is server-side (page/limit in the query); rows open the
 * patient detail. The API never sends health data or a full address.
 */

import { useState } from 'react'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'

import { FilterTabs, LoadErrorCard, Pager, StatusBadge } from '@/components/data/list-helpers'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useGetPatientsQuery, type IdentityStatus } from '@/features/patients/patientsApi'
import { formatDate } from '@/lib/format'

const PAGE_SIZE = 20

const TABS = [
  { value: 'all', labelKey: 'patients.filterAll' },
  { value: 'pending', labelKey: 'status.pending' },
  { value: 'verified', labelKey: 'status.verified' },
  { value: 'rejected', labelKey: 'status.rejected' },
  { value: 'none', labelKey: 'status.none' },
]

export function PatientsPage() {
  const { t } = useTranslation()
  const navigate = useVtNavigate()
  const [identityStatus, setIdentityStatus] = useState<IdentityStatus | 'all'>('all')
  const [page, setPage] = useState(1)

  const { data, isLoading, isError, refetch } = useGetPatientsQuery({
    identityStatus,
    page,
    limit: PAGE_SIZE,
  })

  const changeFilter = (value: string) => {
    setIdentityStatus(value as IdentityStatus | 'all')
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('patients.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('patients.description')}</p>
      </div>

      <FilterTabs tabs={TABS} value={identityStatus} onChange={changeFilter} label={t('patients.filterLabel')} />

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
                  <TableHead>{t('patients.colName')}</TableHead>
                  <TableHead>{t('patients.colGender')}</TableHead>
                  <TableHead>{t('patients.colGovernorate')}</TableHead>
                  <TableHead>{t('patients.colPhone')}</TableHead>
                  <TableHead>{t('patients.colStatus')}</TableHead>
                  <TableHead>{t('patients.colJoined')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                      {t('patients.empty')}
                    </TableCell>
                  </TableRow>
                )}
                {data.items.map((patient) => (
                  <TableRow
                    key={patient.id}
                    tabIndex={0}
                    className="cursor-pointer"
                    onClick={() => void navigate(`/patients/${patient.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        void navigate(`/patients/${patient.id}`)
                      }
                    }}
                  >
                    <TableCell className="font-medium">{patient.fullName ?? '—'}</TableCell>
                    <TableCell>{patient.gender ? t(`gender.${patient.gender}`) : '—'}</TableCell>
                    <TableCell>{patient.governorate ?? '—'}</TableCell>
                    <TableCell dir="ltr" className="text-end">
                      {patient.user?.phoneMasked ?? '—'}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={patient.identityStatus} />
                    </TableCell>
                    <TableCell>{formatDate(patient.createdAt)}</TableCell>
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
