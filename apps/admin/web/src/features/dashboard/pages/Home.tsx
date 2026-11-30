/**
 * src/features/dashboard/pages/Home.tsx
 * ------------------------------------------------------------------
 * The Home overview at `/` — the reference layout rendered with real console
 * data only: a dark hero with the serif greeting and a glass "up next" stack,
 * followed by the shared overview grid (KPIs, throughput chart, schedule,
 * quick actions and the wide recent-bookings table).
 */

import { useAuth } from '@/hooks/useAuth'
import { ROLE_LABELS } from '@/types/enums'

import { HeroGreeting } from '../components/HeroGreeting'
import { OverviewGrid } from '../components/OverviewGrid'
import { useHomeOverview } from '../hooks/useHomeOverview'

export function Home() {
  const { user } = useAuth()
  const overview = useHomeOverview()

  return (
    <>
      <HeroGreeting
        name={user?.name ?? 'there'}
        roleLabel={ROLE_LABELS[user?.role ?? 'admin']}
        subtitle="Provider vetting, patient verification, home-visit bookings and provider finance — reviewed from one console."
        previews={overview.heroPreviews}
        isLoading={overview.isScheduleLoading}
      />

      <div className="mx-auto max-w-[1400px] px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <OverviewGrid overview={overview} />
      </div>
    </>
  )
}

export default Home
