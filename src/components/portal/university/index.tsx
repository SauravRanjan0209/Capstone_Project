'use client'

import type { UniversityView } from '@/components/portal/types'
import { UniversityDashboardView } from './dashboard'
import { DepartmentsView } from './departments'
import { CoursesView } from './courses'
import { SubjectsView } from './subjects'
import { SkillMappingView } from './skill-mapping'
import { UniversityStudentsView } from './students'

/**
 * UniversityPortal — top-level router for the university-facing portal.
 * Renders the appropriate sub-view based on the active navigation id.
 */
export function UniversityPortal({ view }: { view: UniversityView }) {
  switch (view) {
    case 'uni-dashboard':
      return <UniversityDashboardView />
    case 'uni-departments':
      return <DepartmentsView />
    case 'uni-courses':
      return <CoursesView />
    case 'uni-subjects':
      return <SubjectsView />
    case 'uni-mapping':
      return <SkillMappingView />
    case 'uni-students':
      return <UniversityStudentsView />
    default:
      return <UniversityDashboardView />
  }
}
