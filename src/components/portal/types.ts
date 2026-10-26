// Shared portal view types - kept separate to allow portal subdirectories
// to import without circular dependencies.

export type StudentView =
  | 'student-dashboard' | 'student-profile' | 'student-skills' | 'student-resume'
  | 'student-recommendations' | 'student-applications' | 'student-opportunities'
  | 'student-skillgap' | 'student-assistant'

export type UniversityView =
  | 'uni-dashboard' | 'uni-departments' | 'uni-courses' | 'uni-subjects'
  | 'uni-mapping' | 'uni-students'

export type IndustryView =
  | 'ind-dashboard' | 'ind-opportunities' | 'ind-applications'
  | 'ind-candidates' | 'ind-company'

export type AdminView =
  | 'admin-dashboard' | 'admin-companies' | 'admin-placements' | 'admin-reports'
