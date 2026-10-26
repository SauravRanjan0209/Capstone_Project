'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  Sparkles, Loader2, Network, CheckCircle2, AlertTriangle, FileText, Lightbulb, BookOpen,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { LoadingState, ErrorState, EmptyState } from '@/components/portal/shared/util'

interface SubjectOption {
  id: string
  subjectName: string
  subjectCode: string | null
  semester: number | null
  syllabusText: string | null
  learningOutcomes: string | null
  course: { id: string; courseName: string; department: { id: string; name: string } }
}

interface MatchedSkill {
  skill_name: string
  coverage_level: string
  mapping_score: number
  rationale: string
}
interface MappingResult {
  matched_skills: MatchedSkill[]
  missing_skills: string[]
  alignment_summary: string
}
interface MappingResponse {
  mapping: MappingResult
}

const COVERAGE_BADGE: Record<string, string> = {
  basic: 'bg-slate-100 text-slate-700',
  intermediate: 'bg-sky-100 text-sky-700',
  advanced: 'bg-violet-100 text-violet-700',
}

const COVERAGE_PROGRESS: Record<string, string> = {
  basic: '[&_[data-slot=progress-indicator]]:bg-slate-400',
  intermediate: '[&_[data-slot=progress-indicator]]:bg-sky-500',
  advanced: '[&_[data-slot=progress-indicator]]:bg-violet-600',
}

function coverageScore(level: string, score: number): number {
  if (score > 0) return Math.round(score)
  const map: Record<string, number> = { basic: 33, intermediate: 66, advanced: 100 }
  return map[level] ?? 0
}

export function SkillMappingView() {
  const { toast } = useToast()
  const [subjects, setSubjects] = useState<SubjectOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [subjectId, setSubjectId] = useState<string>('')
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<MappingResult | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/university/subjects', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const data = await res.json()
      setSubjects(data.subjects || [])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load subjects'
      setError(msg)
      toast({ title: 'Could not load subjects', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const selected = useMemo(
    () => subjects.find((s) => s.id === subjectId) || null,
    [subjects, subjectId],
  )

  const handleMap = async () => {
    if (!subjectId) {
      toast({ title: 'Select a subject first', variant: 'destructive' })
      return
    }
    setAnalyzing(true)
    setResult(null)
    try {
      const res = await fetch(`/api/ai/mapping?subjectId=${encodeURIComponent(subjectId)}`, {
        method: 'POST',
        cache: 'no-store',
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      const data = (await res.json()) as MappingResponse
      setResult(data.mapping)
      toast({
        title: 'AI mapping complete',
        description: `${data.mapping.matched_skills.length} skills matched`,
      })
    } catch (e) {
      toast({
        title: 'AI mapping failed',
        description: e instanceof Error ? e.message : 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setAnalyzing(false)
    }
  }

  if (loading) return <LoadingState label="Loading subjects..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Network className="h-6 w-6 text-violet-600" />
          AI Skill Mapping
        </h1>
        <p className="text-sm text-muted-foreground">
          Align a subject&apos;s syllabus with the central industry skill dictionary using AI.
        </p>
      </div>

      {/* AI input panel */}
      <Card className="border-violet-200/60 bg-gradient-to-br from-violet-50 via-white to-emerald-50/60">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <div className="rounded-md bg-violet-100 text-violet-700 p-1.5">
              <Sparkles className="h-4 w-4" />
            </div>
            Subject Selector
          </CardTitle>
          <CardDescription>
            Choose a subject and run AI to map its syllabus to industry skills.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="subject-select">Subject</Label>
            <Select value={subjectId} onValueChange={(v) => { setSubjectId(v); setResult(null) }}>
              <SelectTrigger id="subject-select" className="w-full">
                <SelectValue placeholder="Select a subject..." />
              </SelectTrigger>
              <SelectContent>
                {subjects.length === 0 ? (
                  <div className="text-xs text-muted-foreground px-3 py-2">
                    No subjects found. Create subjects first.
                  </div>
                ) : (
                  subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.subjectName}
                      {s.subjectCode && ` (${s.subjectCode})`}
                      {' — '}
                      {s.course.courseName}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Syllabus preview */}
          {selected && (
            <div className="rounded-lg border bg-background/70 p-4 space-y-2">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <FileText className="h-3.5 w-3.5" />
                Syllabus preview — {selected.subjectName}
              </p>
              <div className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{selected.course.courseName}</span>
                {' / '}
                {selected.course.department.name}
                {selected.semester && ` / Semester ${selected.semester}`}
              </div>
              {selected.syllabusText ? (
                <p className="text-sm whitespace-pre-wrap line-clamp-6 text-foreground/80">
                  {selected.syllabusText}
                </p>
              ) : (
                <p className="text-xs text-amber-700 italic">
                  No syllabus text set. Edit the subject first to add one.
                </p>
              )}
              {selected.learningOutcomes && (
                <details className="text-xs">
                  <summary className="cursor-pointer text-muted-foreground">Learning outcomes</summary>
                  <p className="whitespace-pre-wrap text-foreground/80 mt-1 pl-2 border-l-2 border-violet-200">
                    {selected.learningOutcomes}
                  </p>
                </details>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <Button
              onClick={handleMap}
              disabled={!subjectId || analyzing}
              className="bg-violet-600 hover:bg-violet-700"
            >
              {analyzing
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <Sparkles className="h-4 w-4" />}
              Map skills with AI
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Analyzing state */}
      {analyzing && !result && (
        <Card>
          <CardContent className="py-10 flex flex-col items-center gap-3 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
            <p className="text-sm text-muted-foreground">
              AI is analyzing the syllabus and matching skills...
            </p>
            <Skeleton className="h-32 w-full max-w-2xl" />
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {!analyzing && !result && (
        <EmptyState
          title="No mapping yet"
          description="Pick a subject above and run AI mapping to see matched and missing skills."
          icon={Sparkles}
        />
      )}

      {/* Result */}
      {result && !analyzing && (
        <div className="space-y-4">
          {/* Alignment summary */}
          <Card className="border-violet-200/60 bg-gradient-to-br from-violet-50/40 to-emerald-50/30">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-violet-600" />
                Alignment Summary
              </CardTitle>
              <CardDescription>AI-generated overview of curriculum-to-industry alignment</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                {result.alignment_summary || 'No summary provided.'}
              </p>
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-2 gap-4">
            {/* Matched skills */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Matched Skills
                  </span>
                  <Badge className="bg-emerald-100 text-emerald-700">
                    {result.matched_skills.length}
                  </Badge>
                </CardTitle>
                <CardDescription>Skills covered by this subject</CardDescription>
              </CardHeader>
              <CardContent>
                {result.matched_skills.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No skills matched the syllabus.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {result.matched_skills.map((m, i) => {
                      const score = coverageScore(m.coverage_level, m.mapping_score)
                      return (
                        <div key={`${m.skill_name}-${i}`} className="border-l-2 border-emerald-300 pl-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium truncate">{m.skill_name}</p>
                            <Badge className={COVERAGE_BADGE[m.coverage_level] || 'bg-slate-100 text-slate-700'}>
                              {m.coverage_level}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <Progress
                              value={score}
                              className={`h-1.5 ${COVERAGE_PROGRESS[m.coverage_level] || ''}`}
                            />
                            <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                              {score}%
                            </span>
                          </div>
                          {m.rationale && (
                            <p className="text-xs text-muted-foreground mt-1 italic">
                              {m.rationale}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Missing skills */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    Missing Skills
                  </span>
                  <Badge className="bg-amber-100 text-amber-700">
                    {result.missing_skills.length}
                  </Badge>
                </CardTitle>
                <CardDescription>Industry skills not yet covered</CardDescription>
              </CardHeader>
              <CardContent>
                {result.missing_skills.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No missing skills — excellent coverage!
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-96 overflow-y-auto">
                    {result.missing_skills.map((sk, i) => (
                      <Badge
                        key={`${sk}-${i}`}
                        variant="outline"
                        className="bg-amber-50 text-amber-800 border-amber-200 text-[11px]"
                      >
                        <BookOpen className="h-2.5 w-2.5 mr-1" />
                        {sk}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
