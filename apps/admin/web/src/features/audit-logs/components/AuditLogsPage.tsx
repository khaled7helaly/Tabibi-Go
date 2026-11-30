/**
 * src/features/audit-logs/components/AuditLogsPage.tsx
 * ------------------------------------------------------------------
 * Audit Logs page - owner-only view of all audit log entries.
 */

'use client'

import { AuditLogsTable } from './AuditLogsTable'
import { useAuditLogsList } from '../hooks/useAuditLogs'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function AuditLogsPage() {
  const {
    logs,
    total,
    currentPage,
    isLoading,
    filters,
    setFilters,
    setPage,
  } = useAuditLogsList({})

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl font-bold tracking-tight">Audit Logs</CardTitle>
          <CardDescription>Owner-only access. Complete history of all important actions in the system.</CardDescription>
        </CardHeader>
      </Card>

      <AuditLogsTable
        logs={logs}
        currentPage={currentPage}
        total={total}
        onPageChange={setPage}
        onFilterChange={setFilters}
        initialFilters={filters}
        isLoading={isLoading}
      />
    </div>
  )
}