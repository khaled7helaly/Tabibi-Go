/**
 * src/pages/patients/PatientDetailPage.tsx
 * ------------------------------------------------------------------
 * GET /patients/:id — one patient (no health data, no full address, masked phone)
 * plus their last 5 verification submissions, each linking to its review screen.
 */

import { Link, useParams } from 'react-router'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'

import { LoadErrorCard, StatusBadge } from '@/components/data/list-helpers'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useGetPatientQuery } from '@/features/patients/patientsApi'
import { ageFromDob, formatDate, formatDateTime } from '@/lib/format'

export function PatientDetailPage() {
  const navigate = useVtNavigate()
  const { t } = useTranslation()
  const { id = '' } = useParams()
  const { data: patient, isLoading, isError, refetch } = useGetPatientQuery(id)

  if (isError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">{t('patients.detailTitle')}</h1>
        <LoadErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  if (isLoading || !patient) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <Card>
          <CardContent className="p-6">
            <div className="h-40 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      </div>
    )
  }

  const age = ageFromDob(patient.dateOfBirth)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{patient.fullName ?? t('patients.unnamed')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('patients.detailTitle')}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('patients.infoTitle')}</CardTitle>
          <CardDescription>
            <StatusBadge status={patient.identityStatus} />
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.colGender')}</dt>
              <dd className="text-sm font-medium">{patient.gender ? t(`gender.${patient.gender}`) : '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.dob')}</dt>
              <dd className="text-sm font-medium">
                {formatDate(patient.dateOfBirth)}
                {age !== null ? ` (${t('patients.ageYears', { age })})` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.location')}</dt>
              <dd className="text-sm font-medium">
                {[patient.location.governorate, patient.location.area].filter(Boolean).join(' · ') || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.colPhone')}</dt>
              <dd className="text-sm font-medium" dir="ltr">
                {patient.user?.phoneMasked ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.account')}</dt>
              <dd className="text-sm font-medium">
                {patient.user ? (patient.user.isActive ? t('patients.accountActive') : t('patients.accountInactive')) : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('patients.colJoined')}</dt>
              <dd className="text-sm font-medium">{formatDate(patient.createdAt)}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('patients.submissionsTitle')}</CardTitle>
          <CardDescription>{t('patients.submissionsDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          {patient.verifications.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('patients.noSubmissions')}</p>
          ) : (
            <ul className="divide-y">
              {patient.verifications.map((submission) => (
                <li key={submission.id}>
                  <Link
                    to={`/patient-verifications/${submission.id}`}
                    onClick={(e) => { e.preventDefault(); navigate(`/patient-verifications/${submission.id}`) }}
                    className="flex items-center justify-between gap-4 py-3 text-sm transition-colors hover:bg-[#BFE0E4]/60 dark:hover:bg-[#123F46]/60 rounded-md px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex items-center gap-3">
                      <StatusBadge status={submission.status} />
                      <span className="text-muted-foreground">{formatDateTime(submission.createdAt)}</span>
                    </span>
                    <span className="text-xs text-primary">{t('patients.viewSubmission')}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
