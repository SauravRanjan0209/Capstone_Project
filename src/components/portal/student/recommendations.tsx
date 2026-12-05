'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Collapsible, CollapsibleTrigger, CollapsibleContent,
} from '@/components/ui/collapsible'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import {
  Sparkles, Loader2, Building2, MapPin, Briefcase, CheckCircle2,
  AlertTriangle, ArrowRight, DollarSign, Wand2, Bookmark, Lightbulb,
  GraduationCap, ChevronDown, BookOpen, Clock, Info,
} from 'lucide-react'

interface Opportunity {
  id: string
  title: string
  opportunityType: string
  location: string | null
  workMode: string | null
  stipend: number | null
  salaryMin: number | null
  salaryMax: number | null
  company: { id: string; name: string } | null
}

interface LearningPath {
  skill: string
  resources: string[]
  estimated_weeks: number
}

interface RecommendationExplanation {
  reasons?: string[]
  strengths?: string[]
  concerns?: string[]
  matched_skills?: string[]
  missing_skills?: string[]
  recommended_skills_to_learn?: string[]
  learning_paths?: LearningPath[]
  weighted_match_percentage?: number
}

interface Recommendation {
  id: string
  matchScore: number | null
  explanation: string | RecommendationExplanation | null
  generatedAt?: string
  opportunity: Opportunity
  // enhanced (MERN) flat fields
  weightedMatchPercentage?: number
  matchedSkills?: string[]
  missingSkills?: string[]
  recommendedSkillsToLearn?: string[]
  learningPaths?: LearningPath[]
}

function parseExplanation(raw: string | RecommendationExplanation | null | undefined): RecommendationExplanation {
  if (!raw) return {}
  if (typeof raw === 'object') return raw as RecommendationExplanation
  try {
    return JSON.parse(raw) as RecommendationExplanation
  } catch {
    return { reasons: [raw] }
  }
}

function scoreColor(score: number): string {
  if (score >= 75) return 'text-emerald-600'
  if (score >= 50) return 'text-violet-600'
  return 'text-amber-600'
}

function scoreRingColor(score: number): string {
  if (score >= 75) return '#10b981'
  if (score >= 50) return '#8b5cf6'
  return '#f59e0b'
}

function money(o: Opportunity): string | null {
  if (o.stipend) return `₹${o.stipend.toLocaleString()}/mo`
  if (o.salaryMin || o.salaryMax) {
    const lo = o.salaryMin ? `${(o.salaryMin / 100000).toFixed(1)}L` : ''
    const hi = o.salaryMax ? `${(o.salaryMax / 100000).toFixed(1)}L` : ''
    return `₹${lo}${hi ? `–${hi}` : ''}`
  }
  return null
}

function ScoreGauge({ score, label }: { score: number; label: string }) {
  const radius = 36
  const circ = 2 * Math.PI * radius
  const offset = circ - (score / 100) * circ
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-24 h-24">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="8" />
          <circle
            cx="50" cy="50" r={radius}
            fill="none"
            stroke={scoreRingColor(score)}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn('text-xl font-bold', scoreColor(score))}>{Math.round(score)}</span>
        </div>
      </div>
      <p className="text-[10px] text-muted-foreground uppercase tracking-wide mt-1 text-center">{label}</p>
    </div>
  )
}

export function RecommendationsView() {
  const { toast } = useToast()
  const [recs, setRecs] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [applyingId, setApplyingId] = useState<string | null>(null)
  const [bookmarkingId, setBookmarkingId] = useState<string | null>(null)
  const [openPaths, setOpenPaths] = useState<Record<string, boolean>>({})

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/ai/recommend', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const data = await res.json()
      setRecs(data.recommendations || [])
    } catch (e) {
      toast({
        title: 'Could not load recommendations',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const res = await fetch('/api/ai/recommend', { method: 'POST', cache: 'no-store' })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      const data = await res.json()
      const list = data.recommendations || []
      // Sort by matchScore desc (defensive — server already orders)
      list.sort((a: Recommendation, b: Recommendation) => (b.matchScore ?? 0) - (a.matchScore ?? 0))
      setRecs(list)
      setOpenPaths({})
      toast({
        title: list.length > 0 ? 'Fresh recommendations ready' : 'No recommendations',
        description:
          list.length > 0
            ? `${list.length} opportunities ranked by AI fit.`
            : data.message || 'No matching opportunities found. Try updating your skills.',
      })
    } catch (e) {
      toast({
        title: 'Generation failed',
        description: e instanceof Error ? e.message : 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setGenerating(false)
    }
  }

  const handleApply = async (r: Recommendation) => {
    setApplyingId(r.id)
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ opportunityId: r.opportunity.id }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      toast({
        title: 'Application submitted',
        description: `Applied to ${r.opportunity.title}`,
      })
      setRecs((prev) => prev.filter((x) => x.id !== r.id))
    } catch (e) {
      toast({
        title: 'Could not apply',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setApplyingId(null)
    }
  }

  const handleBookmark = async (r: Recommendation) => {
    setBookmarkingId(r.id)
    try {
      const res = await fetch(`/api/opportunities/${r.opportunity.id}/bookmark`, {
        method: 'POST',
        cache: 'no-store',
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      toast({
        title: 'Saved',
        description: `${r.opportunity.title} added to your bookmarks.`,
      })
    } catch (e) {
      toast({
        title: 'Could not bookmark',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setBookmarkingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Recommendations</h1>
          <p className="text-sm text-muted-foreground">
            Personalized opportunity rankings based on your skill profile.
          </p>
        </div>
        <Button onClick={handleGenerate} disabled={generating}>
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
          Generate Fresh Recommendations
        </Button>
      </div>

      {/* AI banner with how-it-works explanation */}
      <Card className="border-emerald-200/60 bg-gradient-to-br from-emerald-50/50 via-white to-violet-50/40">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="rounded-md bg-emerald-100 text-emerald-700 p-2 shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">How AI recommendations work</p>
              <p className="text-xs text-muted-foreground">
                The system follows a 3-step process to match you with opportunities:
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-2 pl-1">
            <div className="rounded-md bg-white/60 border border-emerald-100 p-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="rounded-full bg-emerald-600 text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center">1</span>
                <p className="text-xs font-semibold text-emerald-800">Fetch your skills</p>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Reads your MySkills profile + skills extracted from your uploaded resume.
              </p>
            </div>
            <div className="rounded-md bg-white/60 border border-violet-100 p-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="rounded-full bg-violet-600 text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center">2</span>
                <p className="text-xs font-semibold text-violet-800">Match against opportunities</p>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Compares your skills to each opportunity&apos;s required skills using a weighted algorithm + LLM reasoning.
              </p>
            </div>
            <div className="rounded-md bg-white/60 border border-amber-100 p-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="rounded-full bg-amber-600 text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center">3</span>
                <p className="text-xs font-semibold text-amber-800">Rank &amp; explain</p>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Ranks by match score, shows matched/missing skills, and suggests a learning path for gaps.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-1.5 pt-1 border-t border-emerald-100/60">
            <Info className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
            <p className="text-[11px] text-muted-foreground">
              <strong>About &quot;Apply now&quot;:</strong> This submits an application within this platform&apos;s
              internal recruitment system — it does <strong>not</strong> apply to an external real-world job.
              The recruiter for that company will see your application in their Industry Portal.
              Recommendations auto-invalidate when your skills change — click <strong>Generate</strong> to refresh.
            </p>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-56" />)}
        </div>
      ) : generating ? (
        <Card>
          <CardContent className="py-12 flex flex-col items-center gap-3 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
            <p className="text-sm text-muted-foreground">
              AI is analyzing your profile against open opportunities (this takes 5–15 seconds)…
            </p>
            <Skeleton className="h-32 w-full max-w-xl" />
          </CardContent>
        </Card>
      ) : recs.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center space-y-2">
            <div className="mx-auto w-fit rounded-full bg-muted p-3 text-muted-foreground">
              <Sparkles className="h-6 w-6" />
            </div>
            <p className="font-medium">No recommendations yet</p>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              {`Generate fresh recommendations to see which opportunities best match your skills, or update your skills to get better matches.`}
            </p>
            <Button onClick={handleGenerate} className="mt-2">
              <Sparkles className="h-4 w-4" /> Generate now
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {recs.map((r) => {
            const llmScore = Math.round(r.matchScore ?? 0)
            const weighted = typeof r.weightedMatchPercentage === 'number'
              ? Math.round(r.weightedMatchPercentage)
              : null
            const expl = parseExplanation(r.explanation)
            const matched = r.matchedSkills || expl.matched_skills || []
            const missing = r.missingSkills || expl.missing_skills || []
            const recommendedLearn = r.recommendedSkillsToLearn || expl.recommended_skills_to_learn || []
            const paths = r.learningPaths || expl.learning_paths || []
            const reasons = expl.reasons || []
            const strengths = expl.strengths || []
            const concerns = expl.concerns || []
            const pathsOpen = !!openPaths[r.id]
            return (
              <Card key={r.id} className="overflow-hidden">
                <CardContent className="p-4 md:p-5">
                  <div className="flex flex-col md:flex-row gap-4">
                    {/* Scores column */}
                    <div className="md:w-40 shrink-0 flex md:flex-col items-center md:items-start gap-3 md:gap-2">
                      <ScoreGauge score={llmScore} label="LLM match score" />
                      {weighted != null && (
                        <div className="w-full md:w-40 space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Weighted</span>
                            <span className="font-semibold text-slate-700">{weighted}%</span>
                          </div>
                          <Progress value={weighted} className="h-1.5" />
                          <p className="text-[10px] text-muted-foreground">
                            Deterministic skill-weight match.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Body */}
                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold leading-tight">{r.opportunity.title}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Building2 className="h-3 w-3" />
                            {r.opportunity.company?.name ?? 'Unknown'}
                          </p>
                        </div>
                        <Badge className={r.opportunity.opportunityType === 'internship' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>
                          {r.opportunity.opportunityType}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                        {r.opportunity.location && (
                          <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{r.opportunity.location}</span>
                        )}
                        {r.opportunity.workMode && (
                          <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{r.opportunity.workMode}</span>
                        )}
                        {money(r.opportunity) && (
                          <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" />{money(r.opportunity)}</span>
                        )}
                      </div>

                      {/* Matched / Missing / Recommended */}
                      <div className="grid sm:grid-cols-3 gap-2">
                        <div className="rounded-md bg-emerald-50/60 border border-emerald-100 p-2">
                          <p className="text-[10px] uppercase font-semibold tracking-wide text-emerald-700 mb-1">
                            Matched ({matched.length})
                          </p>
                          {matched.length === 0 ? (
                            <p className="text-xs text-muted-foreground">None</p>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {matched.map((s, i) => (
                                <Badge key={i} variant="outline" className="text-[10px] border-emerald-200 text-emerald-700">
                                  {s}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="rounded-md bg-rose-50/60 border border-rose-100 p-2">
                          <p className="text-[10px] uppercase font-semibold tracking-wide text-rose-700 mb-1">
                            Missing ({missing.length})
                          </p>
                          {missing.length === 0 ? (
                            <p className="text-xs text-muted-foreground">None</p>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {missing.map((s, i) => (
                                <Badge key={i} variant="outline" className="text-[10px] border-rose-200 text-rose-700">
                                  {s}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="rounded-md bg-amber-50/60 border border-amber-100 p-2">
                          <p className="text-[10px] uppercase font-semibold tracking-wide text-amber-700 mb-1">
                            Learn next ({recommendedLearn.length})
                          </p>
                          {recommendedLearn.length === 0 ? (
                            <p className="text-xs text-muted-foreground">No suggestions</p>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {recommendedLearn.map((s, i) => (
                                <Badge key={i} className="text-[10px] bg-amber-100 text-amber-800 border border-amber-200">
                                  {i + 1}. {s}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Reasons / Strengths / Concerns */}
                      {(reasons.length > 0 || strengths.length > 0 || concerns.length > 0) && (
                        <div className="grid sm:grid-cols-3 gap-2">
                          {reasons.length > 0 && (
                            <div>
                              <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground mb-1">
                                Why this fits
                              </p>
                              <ul className="space-y-0.5 max-h-32 overflow-y-auto pr-1">
                                {reasons.slice(0, 3).map((reason, i) => (
                                  <li key={i} className="text-xs flex items-start gap-1">
                                    <ArrowRight className="h-3 w-3 mt-0.5 text-muted-foreground shrink-0" />
                                    <span>{reason}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {strengths.length > 0 && (
                            <div>
                              <p className="text-[10px] uppercase font-semibold tracking-wide text-emerald-700 mb-1">
                                Strengths
                              </p>
                              <ul className="space-y-0.5 max-h-32 overflow-y-auto pr-1">
                                {strengths.slice(0, 3).map((s, i) => (
                                  <li key={i} className="text-xs flex items-start gap-1">
                                    <CheckCircle2 className="h-3 w-3 text-emerald-600 mt-0.5 shrink-0" />
                                    <span>{s}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {concerns.length > 0 && (
                            <div>
                              <p className="text-[10px] uppercase font-semibold tracking-wide text-amber-700 mb-1">
                                Concerns
                              </p>
                              <ul className="space-y-0.5 max-h-32 overflow-y-auto pr-1">
                                {concerns.slice(0, 3).map((c, i) => (
                                  <li key={i} className="text-xs flex items-start gap-1">
                                    <AlertTriangle className="h-3 w-3 text-amber-600 mt-0.5 shrink-0" />
                                    <span>{c}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Learning paths collapsible */}
                      {paths.length > 0 && (
                        <Collapsible open={pathsOpen} onOpenChange={(o) => setOpenPaths((p) => ({ ...p, [r.id]: o }))}>
                          <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="sm" className="px-2 text-xs h-7">
                              <BookOpen className="h-3.5 w-3.5 mr-1" />
                              {pathsOpen ? 'Hide' : 'Show'} learning path ({paths.length})
                              <ChevronDown className={cn('h-3.5 w-3.5 ml-1 transition-transform', pathsOpen && 'rotate-180')} />
                            </Button>
                          </CollapsibleTrigger>
                          <CollapsibleContent className="pt-2">
                            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                              {paths.map((p, i) => (
                                <div key={i} className="rounded-md border bg-muted/30 p-2.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-sm font-medium flex items-center gap-1.5">
                                      <GraduationCap className="h-3.5 w-3.5 text-violet-600" />
                                      {p.skill}
                                    </p>
                                    {typeof p.estimated_weeks === 'number' && (
                                      <Badge variant="outline" className="text-[10px]">
                                        <Clock className="h-3 w-3 mr-0.5" /> {p.estimated_weeks}w
                                      </Badge>
                                    )}
                                  </div>
                                  {p.resources && p.resources.length > 0 && (
                                    <ul className="mt-1.5 space-y-0.5">
                                      {p.resources.map((res, j) => (
                                        <li key={j} className="text-xs flex items-start gap-1 text-muted-foreground">
                                          <Lightbulb className="h-3 w-3 mt-0.5 text-amber-600 shrink-0" />
                                          <span>{res}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              ))}
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      )}

                      <div className="flex flex-wrap justify-end gap-2 pt-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleBookmark(r)}
                          disabled={bookmarkingId === r.id}
                        >
                          {bookmarkingId === r.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Bookmark className="h-3.5 w-3.5" />
                          )}
                          Bookmark
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleApply(r)}
                          disabled={applyingId === r.id}
                          title="Submits an in-platform application — the recruiter will see it in their Industry Portal. This does NOT apply to an external real-world job."
                        >
                          {applyingId === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                          Apply now
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
