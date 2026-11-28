// The audit log (Admin API /audit-logs, owner only, read only). Newest
// first; actor and target are populated with a short summary.
import { baseApi } from '../../store/baseApi';
import type { Reviewer } from '../providers/providersApi';

export interface AuditLogItem {
  _id: string;
  action: string;
  actor: Reviewer | null;
  target: {
    _id: string;
    name?: string;
    email?: string;
    role?: string;
    status?: string;
    documentType?: string;
    fileName?: string;
    code?: string;
  } | null;
  targetModel?: string;
  meta?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  createdAt: string;
}
export interface AuditPage {
  items: AuditLogItem[];
  total: number;
  page: number;
}

export const auditApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAuditLogs: build.query<AuditPage, { action: string; actor: string; page: number }>({
      query: ({ action, actor, page }) => ({
        url: '/audit-logs',
        params: { ...(action ? { action } : {}), ...(actor ? { actor } : {}), page },
      }),
      transformResponse: (res: {
        status: string;
        results: number;
        total: number;
        page: number;
        data: { logs: AuditLogItem[] };
      }) => ({ items: res.data.logs, total: res.total, page: res.page }),
      providesTags: ['AuditLog'],
    }),
  }),
});

export const { useGetAuditLogsQuery } = auditApi;
