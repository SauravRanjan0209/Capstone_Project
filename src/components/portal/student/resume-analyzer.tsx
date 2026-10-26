'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from '@/components/ui/accordion'
import { useToast } from '@/hooks/use-toast'
import { useMe } from '@/lib/session'
import {
  Sparkles, FileText, Loader2, ListChecks, GraduationCap, Lightbulb,
  CheckCircle2, Wand2, ChevronRight, Building2,
} from 'lucide-react'

interface ExtractedSkill {
  name: string
  proficiency: string
  evidence: string
}
interface EducationItem { degree: string; institution: string; year: string }
interface AnalysisResult {
  skills: ExtractedSkill[]
  summary: string
  experience_years: number
  education: EducationItem[]
  highlights: string[]
  recommended_roles: string[]
}
interface ResumeRecord {
  id: string
  fileName: string
  analysisStatus: string
  uploadedAt: string
  analysisResult?: string | null
}

const SAMPLE_RESUME = `Aarav Sharma
MCA Candidate — NIT Surat | aarav.sharma@student.ac.in | +91 9876543210

SUMMARY
Final-year Master of Computer Applications student passionate about backend engineering
and ML systems. Built 6+ academic projects in Python, Java and Node.js. CGPA 8.7.

EXPERIENCE
Software Engineering Intern, Tech Mahindra (May 2024 - Jul 2024)
- Built REST APIs in Spring Boot serving 50k requests/day.
- Wrote unit tests with JUnit; reduced production bugs by 20%.

PROJECTS
- Smart Attendance System (Python, OpenCV, Flask) — face recognition with 95% accuracy.
- Resume Analyzer (Node.js, React, OpenAI) — parses resumes and extracts structured skills.

EDUCATION
MCA, National Institute of Technology Surat (2023-2026) — CGPA 8.7
BCA, St. Xavier's College (2020-2023) — 88%

SKILLS
Python (advanced), Java (intermediate), JavaScript (advanced), React (intermediate),
SQL (advanced), Docker (beginner), Git (intermediate), Spring Boot (intermediate),
Machine Learning (intermediate), AWS (beginner)`

export function ResumeAnalyzerView() {
  const { refresh } = useMe()
  const { toast } = useToast()
  const [text, setText] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [resumes, setResumes] = useState<ResumeRecord[]>([])
  const [loadingList, setLoadingList] = useState(true)

  const loadList = async () => {
    setLoadingList(true)
    try {
      const res = await fetch('/api/ai/resume', { cache: 'no-store' })
      const data = await res.json()
      setResumes(data.resumes || [])
    } catch {
      /* silent */
    } finally {
      setLoadingList(false)
    }
  }

  useEffect(() => {
    loadList()
  }, [])

  const handleAnalyze = async () => {
    if (text.trim().length < 20) {
      toast({ title: 'Resume text too short', description: 'Paste at least 20 characters.', variant: 'destructive' })
      return
    }
    setAnalyzing(true)
    setResult(null)
    try {
      const res = await fetch('/api/ai/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ text }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      const data = await res.json()
      setResult(data.analysis as AnalysisResult)
      await Promise.all([loadList(), refresh()])
      toast({ title: 'Analysis complete', description: 'Skills extracted and saved to your profile.' })
    } catch (e) {
      toast({
        title: 'AI analysis failed',
        description: e instanceof Error ? e.message : 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setAnalyzing(false)
    }
  }

  const profBadge = (p: string) => {
    const map: Record<string, string> = {
      beginner: 'bg-slate-100 text-slate-700',
      intermediate: 'bg-sky-100 text-sky-700',
      advanced: 'bg-violet-100 text-violet-700',
      expert: 'bg-emerald-100 text-emerald-700',
    }
    return map[p] || 'bg-slate-100 text-slate-700'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Resume Analyzer</h1>
        <p className="text-sm text-muted-foreground">
          Paste your resume text and let AI extract structured skills, summary and recommended roles.
        </p>
      </div>

      {/* AI panel */}
      <Card className="border-emerald-200/60 bg-gradient-to-br from-emerald-50/50 via-white to-violet-50/40">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <div className="rounded-md bg-emerald-100 text-emerald-700 p-1.5">
              <Sparkles className="h-4 w-4" />
            </div>
            AI Resume Analysis
          </CardTitle>
          <CardDescription>
            Paste the plain-text content of your resume. We&apos;ll extract skills, summary and roles.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Tip: you can copy the text from your PDF resume.
            </p>
            <Button variant="outline" size="sm" onClick={() => setText(SAMPLE_RESUME)}>
              <Wand2 className="h-3.5 w-3.5" /> Use sample
            </Button>
          </div>
          <Textarea
            rows={8}
            placeholder="Paste your resume text here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex justify-end">
            <Button onClick={handleAnalyze} disabled={analyzing || text.trim().length < 20}>
              {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Analyze with AI
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Result */}
      {analyzing && !result && (
        <Card>
          <CardContent className="py-10">
            <div className="flex flex-col items-center gap-3 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              <p className="text-sm text-muted-foreground">
                AI is reading your resume and extracting skills...
              </p>
              <Skeleton className="h-32 w-full max-w-xl" />
            </div>
          </CardContent>
        </Card>
      )}

      {result && (
        <div className="space-y-4">
          {/* Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-emerald-600" /> Professional Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed">{result.summary}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge variant="outline">{result.experience_years} yr experience</Badge>
                {result.recommended_roles?.slice(0, 4).map((r) => (
                  <Badge key={r} className="bg-violet-100 text-violet-700">{r}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-4">
            {/* Extracted skills */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ListChecks className="h-4 w-4 text-violet-600" /> Extracted Skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                {result.skills?.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No skills detected.</p>
                ) : (
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {result.skills?.map((s, i) => (
                      <div key={i} className="border-l-2 border-violet-200 pl-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium">{s.name}</p>
                          <Badge className={profBadge(s.proficiency)}>{s.proficiency}</Badge>
                        </div>
                        {s.evidence && (
                          <p className="text-xs text-muted-foreground mt-0.5">{s.evidence}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Highlights */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-amber-600" /> Highlights
                </CardTitle>
              </CardHeader>
              <CardContent>
                {result.highlights?.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No highlights detected.</p>
                ) : (
                  <ul className="space-y-2">
                    {result.highlights?.map((h, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {result.education && result.education.length > 0 && (
                  <>
                    <div className="mt-4 pt-3 border-t">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                        Education
                      </p>
                      <div className="space-y-2">
                        {result.education.map((e, i) => (
                          <div key={i} className="flex items-start gap-2 text-sm">
                            <GraduationCap className="h-4 w-4 text-violet-600 mt-0.5 shrink-0" />
                            <div>
                              <p className="font-medium">{e.degree}</p>
                              <p className="text-xs text-muted-foreground">
                                {e.institution} · {e.year}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Past resumes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Past Resumes</CardTitle>
          <CardDescription>Previously analyzed resumes. Click to view analysis.</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingList ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
            </div>
          ) : resumes.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No resumes analyzed yet. Run your first analysis above.
            </p>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {resumes.map((r) => {
                let parsed: AnalysisResult | null = null
                try {
                  parsed = r.analysisResult ? JSON.parse(r.analysisResult) : null
                } catch { /* ignore */ }
                return (
                  <AccordionItem key={r.id} value={r.id}>
                    <AccordionTrigger>
                      <div className="flex items-center justify-between w-full pr-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span className="text-sm font-medium truncate">{r.fileName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px]">{r.analysisStatus}</Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(r.uploadedAt).toLocaleDateString()}
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      {parsed ? (
                        <div className="space-y-3 pl-1">
                          <p className="text-sm">{parsed.summary}</p>
                          {parsed.skills && parsed.skills.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                                Skills ({parsed.skills.length})
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {parsed.skills.map((s, i) => (
                                  <Badge key={i} variant="secondary" className="text-xs">
                                    {s.name}
                                    <span className="ml-1 opacity-60">· {s.proficiency}</span>
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                          {parsed.recommended_roles && parsed.recommended_roles.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                                Recommended Roles
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {parsed.recommended_roles.map((r2, i) => (
                                  <Badge key={i} className="bg-violet-100 text-violet-700 text-xs">
                                    <Building2 className="h-3 w-3 mr-1" /> {r2}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No parsed analysis available for this resume.
                        </p>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                )
              })}
            </Accordion>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
