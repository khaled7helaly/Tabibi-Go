/**
 * src/pages/providers/ProviderApplicationsPage.tsx
 * ------------------------------------------------------------------
 * GET /provider-applications — the review queue (oldest submitted first).
 * Filter tabs by status, a profession filter (GET /professions, any staff can
 * read it), server-side pagination. A row's "Ready" badge is the API's own
 * readyToApprove (no blockers and interview_required). Rows open the review
 * screen. Drafts never exist here: the API never returns them.
 */

import { useState } from 'react'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'

import { FilterTabs, LoadErrorCard, Pager } from '@/components/data/list-helpers'
import { ApplicationStatusBadge } from '@/components/providers/provider-badges'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useGetApplicationsQuery, useGetProfessionsQuery, type ApplicationStatus } from '@/features/providers/providersApi'
import { formatDateTime } from '@/lib/format'

const PAGE_SIZE = 20

const TABS = [
  { value: 'all', labelKey: 'patients.filterAll' },
  { value: 'submitted', labelKey: 'applications.status.submitted' },
  { value: 'under_review', labelKey: 'applications.status.under_review' },
  { value: 'interview_required', labelKey: 'applications.status.interview_required' },
  { value: 'approved', labelKey: 'applications.status.approved' },
  { value: 'rejected', labelKey: 'applications.status.rejected' },
]

export function ProviderApplicationsPage() {
  const { t, i18n } = useTranslation()
  const navigate = useVtNavigate()
  const [status, setStatus] = useState<ApplicationStatus | 'all'>('all')
  const [professionId, setProfessionId] = useState('all')
  const [page, setPage] = useState(1)

  const { data: professions } = useGetProfessionsQuery()
  const { data, isLoading, isError, refetch } = useGetApplicationsQuery({
    status,
    professionId,
    page,
    limit: PAGE_SIZE,
  })

  const professionName = (id: string | null) => {
    const profession = professions?.find((item) => item._id === id)
    if (!profession) return '—'
    return i18n.language === 'ar' ? profession.nameAr : profession.nameEn
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('applications.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('applications.description')}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterTabs
          tabs={TABS}
          value={status}
          onChange={(value) => {
            setStatus(value as ApplicationStatus | 'all')
            setPage(1)
          }}
          label={t('verifications.filterLabel')}
        />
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
                  <TableHead>{t('applications.colProvider')}</TableHead>
                  <TableHead>{t('applications.colProfession')}</TableHead>
                  <TableHead>{t('patients.colStatus')}</TableHead>
                  <TableHead>{t('verifications.colSubmitted')}</TableHead>
                  <TableHead>{t('applications.colReviewer')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                      {t('applications.empty')}
                    </TableCell>
                  </TableRow>
                )}
                {data.items.map((application) => (
                  <TableRow
                    key={application._id}
                    tabIndex={0}
                    className="cursor-pointer"
                    onClick={() => void navigate(`/provider-applications/${application._id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        void navigate(`/provider-applications/${application._id}`)
                      }
                    }}
                  >
                    <TableCell className="font-medium">
                      {application.providerId?.fullName ?? t('patients.unnamed')}
                      {application.readyToApprove && (
                        <Badge variant="secondary" className="ms-2 bg-green-600/10 text-green-800 dark:text-green-400">
                          {t('applications.ready')}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{professionName(application.professionId)}</TableCell>
                    <TableCell>
                      <ApplicationStatusBadge status={application.status} />
                    </TableCell>
                    <TableCell>{application.submittedAt ? formatDateTime(application.submittedAt) : '—'}</TableCell>
                    <TableCell className="text-muted-foreground">{application.reviewedBy?.name ?? '—'}</TableCell>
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
