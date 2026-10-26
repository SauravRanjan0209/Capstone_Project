'use client'

import type { IndustryView } from '@/components/portal/types'
import { IndustryDashboardView } from './dashboard'
import { OpportunitiesView } from './opportunities'
import { IndustryApplicationsView } from './applications'
import { CandidateMatchingView } from './candidate-matching'
import { CompanyProfileView } from './company-profile'

/**
 * IndustryPortal — top-level router for the industry-facing portal.
 * Renders the appropriate sub-view based on the active navigation id.
 */
export function IndustryPortal({ view }: { view: IndustryView }) {
  switch (view) {
    case 'ind-dashboard':
      return <IndustryDashboardView />
    case 'ind-opportunities':
      return <OpportunitiesView />
    case 'ind-applications':
      return <IndustryApplicationsView />
    case 'ind-candidates':
      return <CandidateMatchingView />
    case 'ind-company':
      return <CompanyProfileView />
    default:
      return <IndustryDashboardView />
  }
}
