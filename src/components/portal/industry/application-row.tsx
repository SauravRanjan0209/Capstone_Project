'use client'

import {
  AccordionItem, AccordionTrigger, AccordionContent,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Loader2, Sparkles, CheckCircle2, XCircle, MessageSquare,
  GraduationCap, Building2, Calendar, AlertTriangle, ArrowRight,
  Target, Brain, ChevronDown,
} from 'lucide-react'
import { PROF_BADGE } from './shared'

export interface Application {
  id: string
  applicationStatus: string
  appliedAt: string
  matchScore: number | null
  matchExplanation: string | null
  coverNote?: string | null
  student: {
    id: string
    degree: string | null
    cgpa: number | null
    graduationYear: number | null
    bio: string | null
    university?: { name: string } | null
    department?: { name: string } | null
    skills?: { proficiency: string; skill: { skillName: string } }[]
  } | null
  opportunity: {
    id: string
    title: string
    opportunityType: string
    location: string | null
    company?: { name: string } | null
  }
}

interface MatchExplanation {
  fit_reasons?: string[]
  risk_factors?: string[]
  shortlist_recommendation?: 'strong' | 'yes' | 'maybe' | 'no'
}

const STATUS_BADGE: Record<string, string> = {
  applied: 'bg-slate-100 text-slate-700',
  shortlisted: 'bg-emerald-100 text-emerald-700',
  interview: 'bg-violet-100 text-violet-700',
  selected: 'bg-emerald-600 text-white',
  rejected: 'bg-rose-100 text-rose-700',
  withdrawn: 'bg-amber-100 text-amber-700',
}

const RECO_BADGE: Record<string, string> = {
  strong: 'bg-emerald-600 text-white',
  yes: 'bg-emerald-100 text-emerald-700',
  maybe: 'bg-amber-100 text-amber-700',
  no: 'bg-rose-100 text-rose-700',
}

function parseExplanation(raw: string | null): MatchExplanation | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as MatchExplanation
  } catch {
    return null
  }
}

function studentLabel(a: Application): string {
  const s = a.student
  if (!s) return 'Unknown candidate'
  if (s.bio) return s.bio.length > 60 ? s.bio.slice(0, 60) + '…' : s.bio
  if (s.degree) return `${s.degree} candidate`
  return 'Anonymous candidate'
}

interface ApplicationRowProps {
  app: Application
  updating: boolean
  onStatusChange: (app: Application, nextStatus: string) => void
}

export function ApplicationRow({ app, updating, onStatusChange }: ApplicationRowProps) {
  const a = app
  const expl = parseExplanation(a.matchExplanation)
  const score = a.matchScore != null ? Math.round(a.matchScore) : null

  return (
    <AccordionItem value={a.id} className="border rounded-md px-3 first:mt-0">
      <AccordionTrigger className="hover:no-underline py-3">
        <div className="flex items-center justify-between w-full pr-3 gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <GraduationCap className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <p className="font-medium truncate text-sm">{studentLabel(a)}</p>
              <p className="text-xs text-muted-foreground truncate">
                {a.opportunity?.title ?? 'Unknown role'}
                {a.opportunity?.company?.name && ` · ${a.opportunity.company.name}`}
                {' · '}{new Date(a.appliedAt).toLocaleDateString()}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {score != null && (
              <Badge variant="outline" className="text-[10px]">{score}% match</Badge>
            )}
            <Badge className={STATUS_BADGE[a.applicationStatus] || 'bg-slate-100 text-slate-700'}>
              {a.applicationStatus}
            </Badge>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-3 pt-1">
          {/* Student profile grid */}
          <div className="grid sm:grid-cols-2 gap-2 text-xs">
            <div className="rounded-md bg-muted/50 p-2">
              <p className="text-[10px] uppercase text-muted-foreground flex items-center gap-1">
                <GraduationCap className="h-3 w-3" /> Degree
              </p>
              <p className="font-medium">{a.student?.degree ?? '—'}</p>
            </div>
            <div className="rounded-md bg-muted/50 p-2">
              <p className="text-[10px] uppercase text-muted-foreground">CGPA</p>
              <p className="font-medium">{a.student?.cgpa ?? '—'}</p>
            </div>
            <div className="rounded-md bg-muted/50 p-2">
              <p className="text-[10px] uppercase text-muted-foreground">Graduation</p>
              <p className="font-medium">{a.student?.graduationYear ?? '—'}</p>
            </div>
            <div className="rounded-md bg-muted/50 p-2">
              <p className="text-[10px] uppercase text-muted-foreground flex items-center gap-1">
                <Building2 className="h-3 w-3" /> University
              </p>
              <p className="font-medium truncate">{a.student?.university?.name ?? '—'}</p>
            </div>
          </div>

          {a.student?.bio && (
            <div>
              <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground mb-1">Bio</p>
              <p className="text-sm whitespace-pre-wrap rounded-md bg-muted/30 p-2">{a.student.bio}</p>
            </div>
          )}

          {a.student?.skills && a.student.skills.length > 0 && (
            <div>
              <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground mb-1.5">Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {a.student.skills.map((sk, i) => (
                  <Badge key={i} variant="outline" className="text-[10px] gap-1">
                    {sk.skill.skillName}
                    {sk.proficiency && (
                      <span className={PROF_BADGE[sk.proficiency] + ' px-1 rounded text-[9px]'}>
                        {sk.proficiency}
                      </span>
                    )}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* AI match panel */}
          {score != null && expl ? (
            <div className="rounded-md border border-emerald-200 bg-gradient-to-br from-amber-50 to-emerald-50 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold flex items-center gap-1.5 text-emerald-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Match Analysis — {score}%
                </p>
                {expl.shortlist_recommendation && (
                  <Badge className={RECO_BADGE[expl.shortlist_recommendation] || 'bg-slate-100 text-slate-700'}>
                    <Target className="h-3 w-3 mr-1" />
                    {expl.shortlist_recommendation} fit
                  </Badge>
                )}
              </div>
              {expl.fit_reasons && expl.fit_reasons.length > 0 && (
                <div>
                  <p className="text-[10px] uppercase font-semibold tracking-wide text-emerald-700 mb-1">Fit reasons</p>
                  <ul className="space-y-0.5">
                    {expl.fit_reasons.map((r, i) => (
                      <li key={i} className="text-xs flex items-start gap-1.5">
                        <CheckCircle2 className="h-3 w-3 mt-0.5 text-emerald-600 shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {expl.risk_factors && expl.risk_factors.length > 0 && (
                <div>
                  <p className="text-[10px] uppercase font-semibold tracking-wide text-rose-700 mb-1">Risk factors</p>
                  <ul className="space-y-0.5">
                    {expl.risk_factors.map((r, i) => (
                      <li key={i} className="text-xs flex items-start gap-1.5">
                        <AlertTriangle className="h-3 w-3 mt-0.5 text-rose-600 shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-md border border-amber-200 bg-amber-50/50 p-2.5 text-xs text-amber-800 flex items-center gap-2">
              <Brain className="h-4 w-4 shrink-0" />
              <span>
                No AI match analysis yet. Run <strong>AI Candidate Matching</strong> to score and rank this applicant.
              </span>
            </div>
          )}

          {a.coverNote && (
            <div>
              <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground mb-1 flex items-center gap-1">
                <MessageSquare className="h-3 w-3" /> Cover note
              </p>
              <p className="text-sm whitespace-pre-wrap rounded-md bg-muted/50 p-2">{a.coverNote}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm" variant="outline"
              disabled={updating || a.applicationStatus === 'shortlisted'}
              onClick={() => onStatusChange(a, 'shortlisted')}
              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Shortlist
            </Button>
            <Button
              size="sm" variant="outline"
              disabled={updating || a.applicationStatus === 'interview'}
              onClick={() => onStatusChange(a, 'interview')}
              className="border-violet-200 text-violet-700 hover:bg-violet-50"
            >
              <Calendar className="h-3.5 w-3.5" /> Interview
            </Button>
            <Button
              size="sm"
              disabled={updating || a.applicationStatus === 'selected'}
              onClick={() => onStatusChange(a, 'selected')}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {updating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
              Select
            </Button>
            <Button
              size="sm" variant="outline"
              disabled={updating || a.applicationStatus === 'rejected'}
              onClick={() => onStatusChange(a, 'rejected')}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              <XCircle className="h-3.5 w-3.5" /> Reject
            </Button>
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  )
}
