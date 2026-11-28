/**
 * src/pages/Dashboard.tsx
 * ------------------------------------------------------------------
 * The admin home page, wired to GET /api/v1/dashboard (features/dashboard/dashboardApi).
 *
 * The backend returns only the sections the signed-in staff may see; a section that
 * failed to load answers { unavailable: true }. Both are handled here: absent
 * sections are not rendered at all, unavailable ones show a small notice instead of
 * breaking the page — the same contract as the backend. Fully bilingual (i18n).
 */

import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { formatDateTime, formatNumber, formatPiastres, formatRelative, humanize } from '@/lib/format'
import {
  isUnavailable,
  useGetDashboardQuery,
  type AssessmentsSection,
  type BalanceSection,
  type BookingsSection,
  type CommissionSection,
  type OperationsSection,
  type PatientsSection,
  type ProvidersSection,
  type ServicesSection,
  type StaffSection,
} from '@/features/dashboard/dashboardApi'

// ------------------------------------------------------------------
// Small building blocks
// ------------------------------------------------------------------

function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div>
      <p className="text-[12px] font-bold uppercase tracking-[1.2px] text-[#123F46] dark:text-[#55E6AE]">{label}</p>
      <p className="font-heading text-[28px] font-bold leading-8 tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function Unavailable() {
  const { t } = useTranslation()
  return <p className="text-sm text-muted-foreground">{t('dashboard.unavailable')}</p>
}

function SectionCard({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

// ------------------------------------------------------------------
// Section cards (one per backend section key)
// ------------------------------------------------------------------

function ProvidersCard({ section }: { section: ProvidersSection }) {
  const { t } = useTranslation()
  const open = section.applications.submitted + section.applications.under_review + section.applications.interview_required
  return (
    <SectionCard title={t('dashboard.providers.title')} description={t('dashboard.providers.description')}>
      <div className="grid grid-cols-2 gap-4">
        <Stat label={t('dashboard.providers.open')} value={formatNumber(open)} />
        <Stat label={t('dashboard.providers.waitingSubmitted')} value={formatNumber(section.applications.submitted)} />
        <Stat label={t('dashboard.providers.documentsToReview')} value={formatNumber(section.pendingDocuments)} />
        <Stat
          label={t('dashboard.providers.oldestWaiting')}
          value={section.oldestWaitingSubmittedAt ? formatRelative(section.oldestWaitingSubmittedAt) : '—'}
        />
      </div>
    </SectionCard>
  )
}

function AssessmentsCard({ section }: { section: AssessmentsSection }) {
  const { t } = useTranslation()
  return (
    <SectionCard title={t('dashboard.assessments.title')} description={t('dashboard.assessments.description')}>
      <div className="grid grid-cols-2 gap-4">
        <Stat label={t('dashboard.assessments.upcoming')} value={formatNumber(section.upcoming.length)} />
        <Stat label={t('dashboard.assessments.overdue')} value={formatNumber(section.overdue)} />
      </div>
      {section.upcoming.length > 0 && (
        <ul className="mt-4 space-y-2">
          {section.upcoming.map((item) => (
            <li key={`${item.kind}-${item.id}`} className="flex items-baseline justify-between gap-2 text-sm">
              <span className="truncate">
                {item.kind === 'interview' ? t('dashboard.assessments.interview') : t('dashboard.assessments.exam')}
                {' · '}
                {item.providerName ?? t('dashboard.assessments.unknownProvider')}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(item.scheduledAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}

function PatientsCard({ section }: { section: PatientsSection }) {
  const { t } = useTranslation()
  return (
    <SectionCard title={t('dashboard.patients.title')} description={t('dashboard.patients.description')}>
      <div className="grid grid-cols-2 gap-4">
        <Stat
          label={t('dashboard.patients.pending')}
          value={formatNumber(section.pendingVerifications)}
          hint={section.oldestPendingAt ? t('dashboard.oldestHint', { relative: formatRelative(section.oldestPendingAt) }) : undefined}
        />
        <Stat label={t('dashboard.patients.verified')} value={formatNumber(section.verifiedTotal)} />
        <Stat label={t('dashboard.patients.rejected')} value={formatNumber(section.rejectedTotal)} />
      </div>
    </SectionCard>
  )
}

function ServicesCard({ section }: { section: ServicesSection }) {
  const { t } = useTranslation()
  return (
    <SectionCard title={t('dashboard.services.title')} description={t('dashboard.services.description')}>
      <div className="grid grid-cols-2 gap-4">
        <Stat label={t('dashboard.services.catalogActive')} value={formatNumber(section.catalogActive)} />
        <Stat label={t('dashboard.services.publishedCards')} value={formatNumber(section.publishedCards)} />
        <Stat
          label={t('dashboard.services.openAccess')}
          value={formatNumber(section.accessOpen.requested + section.accessOpen.inAssessment)}
          hint={
            section.oldestOpenRequestedAt
              ? t('dashboard.oldestHint', { relative: formatRelative(section.oldestOpenRequestedAt) })
              : undefined
          }
        />
        <Stat label={t('dashboard.services.overdueExams')} value={formatNumber(section.overdueExams)} />
      </div>
    </SectionCard>
  )
}

function BalanceCard({ section }: { section: BalanceSection }) {
  const { t } = useTranslation()
  return (
    <SectionCard title={t('dashboard.balance.title')} description={t('dashboard.balance.description')}>
      <div className="grid grid-cols-2 gap-4">
        <Stat
          label={t('dashboard.balance.pendingTopups')}
          value={formatNumber(section.pendingTopups)}
          hint={
            section.oldestPendingTopupAt
              ? t('dashboard.oldestHint', { relative: formatRelative(section.oldestPendingTopupAt) })
              : undefined
          }
        />
        <Stat label={t('dashboard.balance.pendingAmount')} value={formatPiastres(section.pendingTopupsAmount)} />
        <Stat label={t('dashboard.balance.providersZeroOrNegative')} value={formatNumber(section.providersZeroOrNegative)} />
      </div>
    </SectionCard>
  )
}

function CommissionCard({ section }: { section: CommissionSection }) {
  const { t } = useTranslation()
  return (
    <SectionCard title={t('dashboard.commission.title')} description={t('dashboard.commission.description')}>
      <Stat label={t('dashboard.commission.rate')} value={`${formatNumber(section.percent)}%`} />
    </SectionCard>
  )
}

function BookingsCard({ section }: { section: BookingsSection }) {
  const { t } = useTranslation()
  const openTotal =
    section.open.pending_provider + section.open.confirmed + section.open.upcoming + section.open.in_progress
  return (
    <SectionCard title={t('dashboard.bookings.title')} description={t('dashboard.bookings.description')}>
      <div className="grid grid-cols-2 gap-4">
        <Stat label={t('dashboard.bookings.open')} value={formatNumber(openTotal)} />
        <Stat label={t('dashboard.bookings.stuck')} value={formatNumber(section.staleOpen)} />
        <Stat label={t('dashboard.bookings.completed')} value={formatNumber(section.completedLast7Days)} />
        <Stat label={t('dashboard.bookings.cancelled')} value={formatNumber(section.cancelledLast7Days)} />
      </div>
    </SectionCard>
  )
}

function StaffCard({ section }: { section: StaffSection }) {
  const { t } = useTranslation()
  return (
    <SectionCard title={t('dashboard.staff.title')} description={t('dashboard.staff.description')}>
      <div className="grid grid-cols-2 gap-4">
        <Stat
          label={t('dashboard.staff.active')}
          value={formatNumber(section.active)}
          hint={t('dashboard.staff.totalHint', { total: formatNumber(section.total) })}
        />
        <Stat
          label={t('dashboard.staff.roles')}
          value={`${formatNumber(section.byRole.owner)} / ${formatNumber(section.byRole['super-admin'])} / ${formatNumber(section.byRole.admin)}`}
          hint={t('dashboard.staff.rolesHint')}
        />
      </div>
    </SectionCard>
  )
}

function OperationsCard({ section }: { section: OperationsSection }) {
  const { t } = useTranslation()
  return (
    <SectionCard title={t('dashboard.operations.title')} description={t('dashboard.operations.description')}>
      {section.latest.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('dashboard.operations.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {section.latest.map((log, index) => (
            <li key={`${log.action}-${log.createdAt}-${index}`} className="flex items-baseline justify-between gap-2 text-sm">
              <span className="truncate">
                {humanize(log.action)}
                {log.actor ? ` · ${log.actor.name}` : ''}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(log.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}

// ------------------------------------------------------------------
// Page
// ------------------------------------------------------------------

export function Dashboard() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const { data, isLoading, isError, refetch } = useGetDashboardQuery()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('dashboard.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {user ? t('dashboard.welcomeBack', { name: user.name }) : t('dashboard.welcome')}
        </p>
      </div>

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-4 w-24 animate-pulse rounded bg-muted" />
              </CardHeader>
              <CardContent>
                <div className="h-16 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {isError && (
        <Card>
          <CardContent className="flex items-center justify-between gap-4 p-6">
            <p className="text-sm text-muted-foreground">{t('dashboard.loadError')}</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="rounded-md border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-[#BFE0E4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-[#123F46]"
            >
              {t('common.tryAgain')}
            </button>
          </CardContent>
        </Card>
      )}

      {data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.sections.providers !== undefined && (
            isUnavailable(data.sections.providers) ? (
              <SectionCard title={t('dashboard.providers.title')}><Unavailable /></SectionCard>
            ) : (
              <ProvidersCard section={data.sections.providers} />
            )
          )}
          {data.sections.assessments !== undefined && (
            isUnavailable(data.sections.assessments) ? (
              <SectionCard title={t('dashboard.assessments.title')}><Unavailable /></SectionCard>
            ) : (
              <AssessmentsCard section={data.sections.assessments} />
            )
          )}
          {data.sections.patients !== undefined && (
            isUnavailable(data.sections.patients) ? (
              <SectionCard title={t('dashboard.patients.title')}><Unavailable /></SectionCard>
            ) : (
              <PatientsCard section={data.sections.patients} />
            )
          )}
          {data.sections.services !== undefined && (
            isUnavailable(data.sections.services) ? (
              <SectionCard title={t('dashboard.services.title')}><Unavailable /></SectionCard>
            ) : (
              <ServicesCard section={data.sections.services} />
            )
          )}
          {data.sections.balance !== undefined && (
            isUnavailable(data.sections.balance) ? (
              <SectionCard title={t('dashboard.balance.title')}><Unavailable /></SectionCard>
            ) : (
              <BalanceCard section={data.sections.balance} />
            )
          )}
          {data.sections.commission !== undefined && (
            isUnavailable(data.sections.commission) ? (
              <SectionCard title={t('dashboard.commission.title')}><Unavailable /></SectionCard>
            ) : (
              <CommissionCard section={data.sections.commission} />
            )
          )}
          {data.sections.bookings !== undefined && (
            isUnavailable(data.sections.bookings) ? (
              <SectionCard title={t('dashboard.bookings.title')}><Unavailable /></SectionCard>
            ) : (
              <BookingsCard section={data.sections.bookings} />
            )
          )}
          {data.sections.staff !== undefined && (
            isUnavailable(data.sections.staff) ? (
              <SectionCard title={t('dashboard.staff.title')}><Unavailable /></SectionCard>
            ) : (
              <StaffCard section={data.sections.staff} />
            )
          )}
          {data.sections.operations !== undefined && (
            isUnavailable(data.sections.operations) ? (
              <SectionCard title={t('dashboard.operations.title')}><Unavailable /></SectionCard>
            ) : (
              <OperationsCard section={data.sections.operations} />
            )
          )}
        </div>
      )}
    </div>
  )
}
