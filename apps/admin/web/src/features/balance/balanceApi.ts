// Provider balances, the ledger, bank top-ups, adjustments and the commission rate
// (Admin API /balance, /commission). Amounts are integer PIASTRES; the rate is a fraction.
import { baseApi } from '../../store/baseApi';
import type { Reviewer } from '../providers/providersApi';

export const LEDGER_TYPES = ['welcome_credit', 'top_up', 'commission', 'adjustment'] as const;
export type LedgerType = (typeof LEDGER_TYPES)[number];
export const TOPUP_STATUSES = ['pending', 'recorded', 'rejected'] as const;
export type TopupStatus = (typeof TOPUP_STATUSES)[number];
export type BalanceState = 'all' | 'zero_or_negative' | 'positive';
export const MONEY_LIMITS = { minTopup: 20000, maxTopup: 100000000, maxAdjustment: 1000000 } as const;

export interface BalanceProviderRow {
  provider: {
    id: string;
    fullName: string | null;
    isApproved: boolean;
    profession: { code: string; nameAr: string | null } | null;
  };
  balance: number;
}
export interface LedgerEntryItem {
  id: string;
  provider: { id: string; fullName: string | null };
  type: LedgerType;
  amount: number;
  balanceAfter: number;
  reference: string | null;
  reason: string | null;
  createdBy: Reviewer | null;
  meta: { bookingPrice?: number; rate?: number } | null;
  createdAt: string;
}
export interface ProviderBalanceDetail extends BalanceProviderRow {
  pendingTopups: number;
  lastEntries: LedgerEntryItem[];
}
export interface TopupItem {
  id: string;
  status: TopupStatus;
  amount: number;
  transferReference: string;
  createdAt: string;
  recordedAt: string | null;
  recordedBy: Reviewer | null;
  rejectionReason: string | null;
  provider: { id: string; fullName: string; balance: number } | null;
}
export interface ReconciliationResult {
  checkedProviders: number;
  ok: boolean;
  mismatchCount: number;
  mismatches: Array<{
    providerId: string;
    fullName: string | null;
    balance: number | null;
    ledgerSum: number;
    difference: number;
  }>;
}
export interface CommissionInfo {
  rate: number;
  percent: number;
  source: 'setting' | 'default';
  updatedAt: string | null;
  updatedBy: Reviewer | null;
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
}

type Envelope<T> = { status: string; data: T };
type ListEnvelope<T, K extends string> = {
  status: string;
  results: number;
  total: number;
  page: number;
  data: Record<K, T[]>;
};

export const balanceApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBalanceProviders: build.query<Page<BalanceProviderRow>, { state: BalanceState; q: string; page: number }>({
      query: ({ state, q, page }) => ({
        url: '/balance/providers',
        params: { state, ...(q ? { q } : {}), page },
      }),
      transformResponse: (res: ListEnvelope<BalanceProviderRow, 'providers'>) => ({
        items: res.data.providers,
        total: res.total,
        page: res.page,
      }),
      providesTags: ['Balance'],
    }),
    getProviderBalance: build.query<ProviderBalanceDetail, string>({
      query: (providerId) => `/balance/providers/${providerId}`,
      transformResponse: (res: Envelope<ProviderBalanceDetail>) => res.data,
      providesTags: ['Balance', 'LedgerEntry', 'BankTopup'],
    }),
    adjustProviderBalance: build.mutation<
      { entry: LedgerEntryItem; balanceAfter: number },
      { providerId: string; amount: number; reason: string; requestId: string; currentPassword: string }
    >({
      query: ({ providerId, ...body }) => ({
        url: `/balance/providers/${providerId}/adjustments`,
        method: 'POST',
        body,
      }),
      transformResponse: (res: Envelope<{ entry: LedgerEntryItem; balanceAfter: number }>) => res.data,
      invalidatesTags: ['Balance', 'LedgerEntry', 'Dashboard', 'AuditLog'],
    }),
    getLedgerEntries: build.query<
      Page<LedgerEntryItem>,
      { providerId?: string; type: LedgerType | 'all'; from: string; to: string; page: number }
    >({
      query: ({ providerId, type, from, to, page }) => ({
        url: '/balance/ledger',
        params: {
          ...(providerId ? { providerId } : {}),
          ...(type === 'all' ? {} : { type }),
          ...(from ? { from } : {}),
          ...(to ? { to } : {}),
          page,
        },
      }),
      transformResponse: (res: ListEnvelope<LedgerEntryItem, 'entries'>) => ({
        items: res.data.entries,
        total: res.total,
        page: res.page,
      }),
      providesTags: ['LedgerEntry'],
    }),
    getTopups: build.query<Page<TopupItem>, { status: TopupStatus | 'all'; page: number }>({
      query: ({ status, page }) => ({ url: '/balance/top-ups', params: { status, page } }),
      transformResponse: (res: ListEnvelope<TopupItem, 'topups'>) => ({
        items: res.data.topups,
        total: res.total,
        page: res.page,
      }),
      providesTags: ['BankTopup'],
    }),
    recordTopup: build.mutation<
      { topup: TopupItem; balanceAfter: number },
      { id: string; currentPassword: string; amount?: number }
    >({
      query: ({ id, ...body }) => ({ url: `/balance/top-ups/${id}/record`, method: 'PATCH', body }),
      transformResponse: (res: Envelope<{ topup: TopupItem; balanceAfter: number }>) => res.data,
      invalidatesTags: ['BankTopup', 'Balance', 'LedgerEntry', 'Dashboard', 'AuditLog'],
    }),
    rejectTopup: build.mutation<{ topup: TopupItem }, { id: string; rejectionReason: string }>({
      query: ({ id, ...body }) => ({ url: `/balance/top-ups/${id}/reject`, method: 'PATCH', body }),
      transformResponse: (res: Envelope<{ topup: TopupItem }>) => res.data,
      invalidatesTags: ['BankTopup', 'Dashboard', 'AuditLog'],
    }),
    recordDirectTopup: build.mutation<
      { topup: TopupItem; balanceAfter: number },
      { providerId: string; amount: number; transferReference: string; currentPassword: string }
    >({
      query: (body) => ({ url: '/balance/top-ups', method: 'POST', body }),
      transformResponse: (res: Envelope<{ topup: TopupItem; balanceAfter: number }>) => res.data,
      invalidatesTags: ['BankTopup', 'Balance', 'LedgerEntry', 'Dashboard', 'AuditLog'],
    }),
    getReconciliation: build.query<ReconciliationResult, void>({
      query: () => '/balance/reconciliation',
      transformResponse: (res: Envelope<ReconciliationResult>) => res.data,
      providesTags: ['Balance'],
    }),
    getCommission: build.query<CommissionInfo, void>({
      query: () => '/commission',
      transformResponse: (res: Envelope<CommissionInfo>) => res.data,
      providesTags: ['Commission'],
    }),
    updateCommission: build.mutation<{ rate: number; previousRate: number }, { rate: number; currentPassword: string }>({
      query: (body) => ({ url: '/commission', method: 'PATCH', body }),
      transformResponse: (res: Envelope<{ rate: number; previousRate: number }>) => res.data,
      invalidatesTags: ['Commission', 'Dashboard', 'AuditLog'],
    }),
  }),
});

export const {
  useGetBalanceProvidersQuery,
  useGetProviderBalanceQuery,
  useAdjustProviderBalanceMutation,
  useGetLedgerEntriesQuery,
  useGetTopupsQuery,
  useRecordTopupMutation,
  useRejectTopupMutation,
  useRecordDirectTopupMutation,
  useGetReconciliationQuery,
  useGetCommissionQuery,
  useUpdateCommissionMutation,
} = balanceApi;
