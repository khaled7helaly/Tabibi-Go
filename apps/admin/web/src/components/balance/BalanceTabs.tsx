/**
 * src/components/balance/BalanceTabs.tsx
 * ------------------------------------------------------------------
 * The sub-navigation of the money section: providers, top-ups, the ledger and
 * the reconciliation are separate routes reached from the one "Balance" entry
 * in the sidebar. The reconciliation tab shows only for owner/super-admin.
 */

import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'

import { FilterTabs } from '@/components/data/list-helpers'
import { useAccess } from '@/hooks/useAccess'

export function BalanceTabs({ active }: { active: string }) {
  const { t } = useTranslation()
  const navigate = useVtNavigate()
  const { hasRole } = useAccess()
  const tabs = [
    { value: 'providers', labelKey: 'balance.tabs.providers' },
    { value: 'topups', labelKey: 'balance.tabs.topups' },
    { value: 'ledger', labelKey: 'balance.tabs.ledger' },
    ...(hasRole(['owner', 'super-admin']) ? [{ value: 'reconciliation', labelKey: 'balance.tabs.reconciliation' }] : []),
  ]
  const paths: Record<string, string> = {
    providers: '/balance',
    topups: '/balance/top-ups',
    ledger: '/balance/ledger',
    reconciliation: '/balance/reconciliation',
  }
  return (
    <FilterTabs
      tabs={tabs}
      value={active}
      onChange={(value) => navigate(paths[value])}
      label={t('balance.tabsLabel')}
    />
  )
}
