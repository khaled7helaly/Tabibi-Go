/**
 * src/routes/services.routes.tsx
 * ------------------------------------------------------------------
 * Route definitions for the Services & Catalog feature.
 * Covers service catalog, categories, service accesses, and service cards.
 */

import { lazy } from 'react'
import { Route } from 'react-router'
import { ROUTES } from './paths'

const ServicesPage = lazy(() =>
  import('@/features/services/pages/ServicesPage').then((m) => ({ default: m.ServicesPage })),
)

export const servicesRoutes = (
  <Route path={ROUTES.services} element={<ServicesPage />} />
)
