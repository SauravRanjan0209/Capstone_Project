'use client'

import type { StudentView } from '@/components/portal/types'
import { DashboardView } from './dashboard'
import { ProfileView } from './profile'
import { SkillsView } from './skills'
import { ResumeAnalyzerView } from './resume-analyzer'
import { OpportunitiesView } from './opportunities'
import { RecommendationsView } from './recommendations'
import { ApplicationsView } from './applications'
import { SkillGapView } from './skill-gap'
import { AssistantView } from './assistant'

/**
 * StudentPortal — top-level router for the student-facing portal.
 * Renders the appropriate sub-view based on the active navigation id.
 */
export function StudentPortal({
  view,
  onNavigate,
}: {
  view: StudentView
  onNavigate?: (v: StudentView) => void
}) {
  switch (view) {
    case 'student-dashboard':
      return <DashboardView onNavigate={onNavigate} />
    case 'student-profile':
      return <ProfileView />
    case 'student-skills':
      return <SkillsView />
    case 'student-resume':
      return <ResumeAnalyzerView />
    case 'student-opportunities':
      return <OpportunitiesView />
    case 'student-recommendations':
      return <RecommendationsView />
    case 'student-applications':
      return <ApplicationsView />
    case 'student-skillgap':
      return <SkillGapView />
    case 'student-assistant':
      return <AssistantView />
    default:
      return <DashboardView onNavigate={onNavigate} />
  }
}
