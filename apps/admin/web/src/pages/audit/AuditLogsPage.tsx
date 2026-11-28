/**
 * src/pages/audit/AuditLogsPage.tsx
 * ------------------------------------------------------------------
 * GET /audit-logs — owner only, read only, newest first. Filters: exact
 * action string (e.g. login.failed) and actor id. Shows who did what to which
 * target (short summary) with the key facts from meta, never secrets.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { LoadErrorCard, Pager } from '@/components/data/list-helpers'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useGetAuditLogsQuery, type AuditLogItem } from '@/features/audit/auditApi'
import { formatDateTime, humanize } from '@/lib/format'

const PAGE_SIZE = 20

function targetLabel(log: AuditLogItem): string {
  const target = log.target
  if (!target) return '—'
  const main = target.name ?? target.code ?? target.fileName ?? target.documentType ?? target._id
  const extra = target.email ?? target.status ?? target.role
  return extra ? `${main} (${extra})` : String(main)
}

function metaSummary(meta: Record<string, unknown> | undefined): string {
  if (!meta) return '—'
  return Object.entries(meta)
    .map(([key, value]) => `${key}: ${typeof value === 'object' ? JSON.stringify(value) : String(value)}`)
    .join(' · ')
}

export function AuditLogsPage() {
  const { t } = useTranslation()
  const [actionInput, setActionInput] = useState('')
  const [actorInput, setActorInput] = useState('')
  const [filters, setFilters] = useState({ action: '', actor: '' })
  const [page, setPage] = useState(1)

  const { data, isLoading, isError, refetch } = useGetAuditLogsQuery({ ...filters, page })
  const actorInvalid = actorInput.trim() !== '' && !/^[a-f0-9]{24}$/i.test(actorInput.trim())

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('audit.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('audit.description')}</p>
      </div>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          if (actorInvalid) return
          setFilters({ action: actionInput.trim(), actor: actorInput.trim() })
          setPage(1)
        }}
      >
        <div className="space-y-1">
          <Label htmlFor="audit-action" className="text-xs">
            {t('audit.actionLabel')}
          </Label>
          <Input
            id="audit-action"
            dir="ltr"
            placeholder="login.failed"
            value={actionInput}
            onChange={(event) => setActionInput(event.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="audit-actor" className="text-xs">
            {t('audit.actorLabel')}
          </Label>
          <Input
            id="audit-actor"
            dir="ltr"
            value={actorInput}
            onChange={(event) => setActorInput(event.target.value)}
          />
        </div>
        <Button type="submit" variant="outline" disabled={actorInvalid}>
          {t('common.apply')}
        </Button>
        {actorInvalid && <p className="text-xs text-destructive">{t('audit.actorInvalid')}</p>}
      </form>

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
                  <TableHead>{t('audit.colDate')}</TableHead>
                  <TableHead>{t('audit.colAction')}</TableHead>
                  <TableHead>{t('audit.colActor')}</TableHead>
                  <TableHead>{t('audit.colTarget')}</TableHead>
                  <TableHead>{t('audit.colDetails')}</TableHead>
                  <TableHead>{t('audit.colIp')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      {t('audit.empty')}
                    </TableCell>
                  </TableRow>
                )}
                {data.items.map((log) => (
                  <TableRow key={log._id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(log.createdAt)}
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{humanize(log.action.replace(/[._]/g, ' '))}</span>
                      <span className="block font-mono text-xs text-muted-foreground" dir="ltr">
                        {log.action}
                      </span>
                    </TableCell>
                    <TableCell>{log.actor ? `${log.actor.name} (${t(`roles.${log.actor.role}`, { defaultValue: log.actor.role })})` : '—'}</TableCell>
                    <TableCell>{targetLabel(log)}</TableCell>
                    <TableCell className="max-w-64 truncate text-xs text-muted-foreground" dir="ltr" title={metaSummary(log.meta)}>
                      {metaSummary(log.meta)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground" dir="ltr">
                      {log.ip ?? '—'}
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
