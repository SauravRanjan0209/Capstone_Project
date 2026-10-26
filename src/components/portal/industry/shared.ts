// Shared types, constants, and helpers for the industry portal's
// AI candidate-matching view. Kept separate so the card component
// and the main view can both import without a circular dependency.

export type ShortlistReco = 'strong' | 'yes' | 'maybe' | 'no'

export interface CandidateStudent {
  id: string
  degree: string | null
  cgpa: number | null
  graduationYear: number | null
  bio: string | null
  university?: string | null
  skills?: { name: string; proficiency: string }[]
}

export interface CandidateMatch {
  student_id: string
  match_score: number
  fit_reasons: string[]
  risk_factors: string[]
  shortlist_recommendation: ShortlistReco
  student: CandidateStudent | null
}

export const RECO_BADGE: Record<ShortlistReco, { className: string; label: string }> = {
  strong: { className: 'bg-emerald-600 text-white', label: 'Strong fit' },
  yes: { className: 'bg-emerald-100 text-emerald-700', label: 'Yes — shortlist' },
  maybe: { className: 'bg-amber-100 text-amber-700', label: 'Maybe' },
  no: { className: 'bg-rose-100 text-rose-700', label: 'Not recommended' },
}

export const PROF_BADGE: Record<string, string> = {
  beginner: 'bg-slate-100 text-slate-700',
  intermediate: 'bg-sky-100 text-sky-700',
  advanced: 'bg-violet-100 text-violet-700',
  expert: 'bg-emerald-100 text-emerald-700',
}

export function scoreColor(score: number): string {
  if (score >= 75) return 'text-emerald-600'
  if (score >= 50) return 'text-violet-600'
  return 'text-amber-600'
}

export function progressBarClass(score: number): string {
  if (score >= 75) return '[&_[data-slot=progress-indicator]]:bg-emerald-500'
  if (score >= 50) return '[&_[data-slot=progress-indicator]]:bg-violet-500'
  return '[&_[data-slot=progress-indicator]]:bg-amber-500'
}

export function candidateLabel(s: CandidateMatch['student']): string {
  if (!s) return 'Anonymous candidate'
  if (s.bio) return s.bio.length > 60 ? s.bio.slice(0, 60) + '…' : s.bio
  if (s.degree) return `${s.degree} candidate`
  return 'Anonymous candidate'
}
