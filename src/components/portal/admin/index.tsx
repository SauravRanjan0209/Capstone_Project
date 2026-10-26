'use client'

import type { AdminView } from '@/components/portal/types'
import { AdminDashboardView } from './dashboard'
import { AdminCompaniesView } from './companies'
import { AdminPlacementsView } from './placements'
import { AdminReportsView } from './reports'

/**
 * AdminPortal — top-level router for the admin-facing portal.
 * Renders the appropriate sub-view based on the active navigation id.
 */
export function AdminPortal({ view }: { view: AdminView }) {
  switch (view) {
    case 'admin-dashboard':
      return <AdminDashboardView />
    case 'admin-companies':
      return <AdminCompaniesView />
    case 'admin-placements':
      return <AdminPlacementsView />
    case 'admin-reports':
      return <AdminReportsView />
    default:
      return <AdminDashboardView />
  }
}
