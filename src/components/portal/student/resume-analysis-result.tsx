'use client'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Sparkles, ListChecks, Lightbulb, GraduationCap, Building2,
  Briefcase, FolderGit2, Award, Tag, Target, AlertTriangle, CheckCircle2,
} from 'lucide-react'

interface ExtractedSkill {
  name: string
  proficiency?: string
  evidence?: string
}
interface EducationItem { degree: string; institution: string; year: string }
interface ExperienceItem {
  role: string
  company: string
  duration: string
  description: string
}
interface ProjectItem {
  name: string
  description: string
  technologies: string[]
}
interface CertificationItem {
  name: string
  issuer: string
  year: string
}

export interface AnalysisResult {
  // legacy
  skills?: ExtractedSkill[]
  summary?: string
  experience_years?: number
  education?: EducationItem[]
  highlights?: string[]
  recommended_roles?: string[]
  // enhanced
  technical_skills?: ExtractedSkill[]
  soft_skills?: ExtractedSkill[]
  work_experience?: ExperienceItem[]
  projects?: ProjectItem[]
  certifications?: CertificationItem[]
  keywords?: string[]
  missing_skills?: string[]
  resume_score?: number
  improvement_suggestions?: string[]
  // markers
  _source?: string  // 'builtin-fallback' when no LLM or Python model was available
}

const PROF_BADGE: Record<string, string> = {
  beginner: 'bg-slate-100 text-slate-700 border-slate-200',
  intermediate: 'bg-sky-100 text-sky-700 border-sky-200',
  advanced: 'bg-violet-100 text-violet-700 border-violet-200',
  expert: 'bg-emerald-100 text-emerald-700 border-emerald-200',
}

function scoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-600'
  if (score >= 60) return 'text-violet-600'
  if (score >= 40) return 'text-amber-600'
  return 'text-rose-600'
}

function scoreRing(score: number): string {
  if (score >= 80) return '#10b981' // emerald-500
  if (score >= 60) return '#8b5cf6' // violet-500
  if (score >= 40) return '#f59e0b' // amber-500
  return '#f43f5e' // rose-500
}

function profBadge(p?: string): string {
  if (!p) return 'bg-slate-100 text-slate-700 border-slate-200'
  return PROF_BADGE[p.toLowerCase()] || 'bg-slate-100 text-slate-700 border-slate-200'
}

function SectionCard({
  title, icon, accent, children, emptyHint,
}: {
  title: string
  icon: React.ComponentType<{ className?: string }>
  accent: string
  children: React.ReactNode
  emptyHint?: string
}) {
  const Icon = icon
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <span className={`rounded-md p-1.5 ${accent}`}>
            <Icon className="h-3.5 w-3.5" />
          </span>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 text-sm">
        {children ?? (emptyHint ? <p className="text-muted-foreground text-xs">{emptyHint}</p> : null)}
      </CardContent>
    </Card>
  )
}

export function ResumeAnalysisResult({ analysis }: { analysis: AnalysisResult }) {
  const techSkills = analysis.technical_skills || analysis.skills || []
  const softSkills = analysis.soft_skills || []
  const work = analysis.work_experience || []
  const projects = analysis.projects || []
  const certifications = analysis.certifications || []
  const education = analysis.education || []
  const keywords = analysis.keywords || []
  const recommendedRoles = analysis.recommended_roles || []
  const missingSkills = analysis.missing_skills || []
  const improvements = analysis.improvement_suggestions || []
  const highlights = analysis.highlights || []
  const score = typeof analysis.resume_score === 'number' ? Math.round(analysis.resume_score) : null

  const radius = 56
  const circ = 2 * Math.PI * radius
  const offset = score != null ? circ - (score / 100) * circ : circ

  return (
    <div className="space-y-4">
      {/* Score + summary hero */}
      <Card className="border-emerald-200/60 bg-gradient-to-br from-emerald-50/60 via-white to-violet-50/40">
        <CardContent className="p-4 md:p-5 flex flex-col md:flex-row items-start md:items-center gap-4">
          {score != null && (
            <div className="relative w-32 h-32 shrink-0 mx-auto md:mx-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle cx="70" cy="70" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
                <circle
                  cx="70" cy="70" r={radius}
                  fill="none"
                  stroke={scoreRing(score)}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={offset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-3xl font-bold ${scoreColor(score)}`}>{score}</span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-wide">resume score</span>
              </div>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 flex items-center gap-1.5 mb-1">
              <Sparkles className="h-3.5 w-3.5" /> AI Resume Analysis
            </p>
            {analysis.summary ? (
              <p className="text-sm leading-relaxed">{analysis.summary}</p>
            ) : (
              <p className="text-sm text-muted-foreground">No professional summary extracted.</p>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              {typeof analysis.experience_years === 'number' && (
                <Badge variant="outline">{analysis.experience_years} yr experience</Badge>
              )}
              {recommendedRoles.slice(0, 4).map((r) => (
                <Badge key={r} className="bg-violet-100 text-violet-700">{r}</Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Technical + Soft skills side-by-side */}
      <div className="grid md:grid-cols-2 gap-4">
        <SectionCard
          title="Technical Skills"
          icon={ListChecks}
          accent="bg-violet-100 text-violet-700"
          emptyHint="No technical skills detected."
        >
          {techSkills.length === 0 ? (
            <p className="text-muted-foreground text-xs">No technical skills detected.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {techSkills.map((s, i) => (
                <Badge key={i} variant="outline" className={`text-xs ${profBadge(s.proficiency)}`}>
                  {s.name}
                  {s.proficiency && <span className="ml-1 opacity-70">· {s.proficiency}</span>}
                </Badge>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Soft Skills"
          icon={Lightbulb}
          accent="bg-amber-100 text-amber-700"
          emptyHint="No soft skills detected."
        >
          {softSkills.length === 0 ? (
            <p className="text-muted-foreground text-xs">No soft skills detected.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {softSkills.map((s, i) => (
                <Badge key={i} variant="outline" className={`text-xs ${profBadge(s.proficiency)}`}>
                  {s.name}
                  {s.proficiency && <span className="ml-1 opacity-70">· {s.proficiency}</span>}
                </Badge>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Work experience + Projects */}
      <div className="grid md:grid-cols-2 gap-4">
        <SectionCard
          title="Work Experience"
          icon={Briefcase}
          accent="bg-emerald-100 text-emerald-700"
          emptyHint="No work experience detected."
        >
          {work.length === 0 ? (
            <p className="text-muted-foreground text-xs">No work experience detected.</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {work.map((w, i) => (
                <div key={i} className="border-l-2 border-emerald-200 pl-3">
                  <p className="font-medium text-sm">{w.role || 'Role'}</p>
                  <p className="text-xs text-muted-foreground">
                    {w.company && <span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{w.company}</span>}
                    {w.duration && <span> · {w.duration}</span>}
                  </p>
                  {w.description && <p className="text-xs mt-1 text-muted-foreground">{w.description}</p>}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Projects"
          icon={FolderGit2}
          accent="bg-violet-100 text-violet-700"
          emptyHint="No projects detected."
        >
          {projects.length === 0 ? (
            <p className="text-muted-foreground text-xs">No projects detected.</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {projects.map((p, i) => (
                <div key={i} className="border-l-2 border-violet-200 pl-3">
                  <p className="font-medium text-sm">{p.name || 'Project'}</p>
                  {p.description && <p className="text-xs text-muted-foreground mt-0.5">{p.description}</p>}
                  {p.technologies && p.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {p.technologies.map((t, j) => (
                        <Badge key={j} variant="secondary" className="text-[10px]">{t}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Certifications + Education */}
      <div className="grid md:grid-cols-2 gap-4">
        <SectionCard
          title="Certifications"
          icon={Award}
          accent="bg-amber-100 text-amber-700"
          emptyHint="No certifications detected."
        >
          {certifications.length === 0 ? (
            <p className="text-muted-foreground text-xs">No certifications detected.</p>
          ) : (
            <ul className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {certifications.map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Award className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">{c.name}</p>
                    {(c.issuer || c.year) && (
                      <p className="text-xs text-muted-foreground">
                        {c.issuer}{c.issuer && c.year ? ' · ' : ''}{c.year}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Education"
          icon={GraduationCap}
          accent="bg-violet-100 text-violet-700"
          emptyHint="No education history detected."
        >
          {education.length === 0 ? (
            <p className="text-muted-foreground text-xs">No education history detected.</p>
          ) : (
            <ul className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {education.map((e, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <GraduationCap className="h-4 w-4 text-violet-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">{e.degree}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.institution}{(e.institution && e.year) ? ' · ' : ''}{e.year}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {/* Keywords + Missing skills + Recommended roles */}
      <div className="grid md:grid-cols-2 gap-4">
        <SectionCard
          title="Keywords"
          icon={Tag}
          accent="bg-slate-200 text-slate-700"
          emptyHint="No keywords extracted."
        >
          {keywords.length === 0 ? (
            <p className="text-muted-foreground text-xs">No keywords extracted.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {keywords.map((k, i) => (
                <Badge key={i} variant="outline" className="text-xs">{k}</Badge>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Missing Skills (target role)"
          icon={Target}
          accent="bg-amber-100 text-amber-700"
          emptyHint="No target role specified — provide one to see missing skills."
        >
          {missingSkills.length === 0 ? (
            <p className="text-muted-foreground text-xs">
              No missing skills detected {analysis.recommended_roles?.length ? 'for your recommended roles.' : '.'}
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {missingSkills.map((s, i) => (
                <Badge key={i} className="bg-amber-100 text-amber-800 border border-amber-200 text-xs">
                  <AlertTriangle className="h-3 w-3 mr-0.5" /> {s}
                </Badge>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Highlights + Recommended roles */}
      {(highlights.length > 0 || recommendedRoles.length > 0) && (
        <div className="grid md:grid-cols-2 gap-4">
          {highlights.length > 0 && (
            <SectionCard
              title="Highlights"
              icon={CheckCircle2}
              accent="bg-emerald-100 text-emerald-700"
            >
              <ul className="space-y-1">
                {highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-sm">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}
          {recommendedRoles.length > 0 && (
            <SectionCard
              title="Recommended Roles"
              icon={Building2}
              accent="bg-violet-100 text-violet-700"
            >
              <div className="flex flex-wrap gap-1.5">
                {recommendedRoles.map((r, i) => (
                  <Badge key={i} className="bg-violet-100 text-violet-700 text-xs">
                    <Building2 className="h-3 w-3 mr-1" /> {r}
                  </Badge>
                ))}
              </div>
            </SectionCard>
          )}
        </div>
      )}

      {/* Improvement suggestions */}
      {improvements.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <span className="rounded-md bg-amber-100 text-amber-700 p-1.5">
                <Lightbulb className="h-3.5 w-3.5" />
              </span>
              Improvement Suggestions
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ol className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {improvements.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 text-[10px] font-semibold mt-0.5">
                    {i + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
