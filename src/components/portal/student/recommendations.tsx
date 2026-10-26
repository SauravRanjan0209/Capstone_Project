'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import {
  Sparkles, Loader2, Building2, MapPin, Briefcase, CheckCircle2,
  AlertTriangle, ArrowRight, DollarSign, Wand2,
} from 'lucide-react'

interface RecommendationExplanation {
  reasons?: string[]
  strengths?: string[]
  concerns?: string[]
}
interface Recommendation {
  id: string
  matchScore: number | null
  explanation: string | null
  generatedAt?: string
  opportunity: {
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
}

export function RecommendationsView() {
  const { toast } = useToast()
  const [recs, setRecs] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [applyingId, setApplyingId] = useState<string | null>(null)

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

  useEffect(() => { load() }, [])

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        cache: 'no-store',
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      const data = await res.json()
      setRecs(data.recommendations || [])
      toast({
        title: 'Fresh recommendations ready',
        description: `${data.recommendations?.length || 0} opportunities ranked by AI fit.`,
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
      // Remove from list since student can't apply twice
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

  const parseExplanation = (raw: string | null): RecommendationExplanation => {
    if (!raw) return {}
    try {
      return JSON.parse(raw) as RecommendationExplanation
    } catch {
      // Some older entries may be a plain string
      return { reasons: [raw] }
    }
  }

  const money = (r: Recommendation) => {
    const o = r.opportunity
    if (o.stipend) return `₹${o.stipend.toLocaleString()}/mo`
    if (o.salaryMin || o.salaryMax) {
      const lo = o.salaryMin ? `${(o.salaryMin / 100000).toFixed(1)}L` : ''
      const hi = o.salaryMax ? `${(o.salaryMax / 100000).toFixed(1)}L` : ''
      return `₹${lo}${hi ? `–${hi}` : ''}`
    }
    return null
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

      {/* AI banner */}
      <Card className="border-emerald-200/60 bg-gradient-to-br from-emerald-50/50 via-white to-violet-50/40">
        <CardContent className="p-4 flex items-center gap-3">
          <div className="rounded-md bg-emerald-100 text-emerald-700 p-2">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium">AI-powered matching</p>
            <p className="text-xs text-muted-foreground">
              Recommendations are ranked by semantic fit. Click <strong>Generate</strong> to refresh.
            </p>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-44" />)}
        </div>
      ) : generating ? (
        <Card>
          <CardContent className="py-12 flex flex-col items-center gap-3 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
            <p className="text-sm text-muted-foreground">
              AI is analyzing your profile against open opportunities...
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
              Generate fresh recommendations to see which opportunities best match your skills.
            </p>
            <Button onClick={handleGenerate} className="mt-2">
              <Sparkles className="h-4 w-4" /> Generate now
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {recs.map((r) => {
            const score = Math.round(r.matchScore ?? 0)
            const expl = parseExplanation(r.explanation)
            const scoreColor =
              score >= 75 ? 'text-emerald-600' :
              score >= 50 ? 'text-violet-600' :
              'text-amber-600'
            return (
              <Card key={r.id} className="overflow-hidden">
                <CardContent className="p-4 md:p-5">
                  <div className="flex flex-col md:flex-row gap-4">
                    {/* Score column */}
                    <div className="md:w-40 shrink-0 flex md:flex-col items-center md:items-start gap-3">
                      <div>
                        <p className={`text-3xl font-bold ${scoreColor}`}>{score}</p>
                        <p className="text-[10px] text-muted-foreground -mt-1">match score</p>
                      </div>
                      <Progress value={score} className="h-2 md:w-32" />
                    </div>

                    {/* Body */}
                    <div className="flex-1 min-w-0 space-y-2">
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
                        {money(r) && (
                          <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" />{money(r)}</span>
                        )}
                      </div>

                      {expl.reasons && expl.reasons.length > 0 && (
                        <div>
                          <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground mb-1">
                            Why this fits
                          </p>
                          <ul className="space-y-0.5">
                            {expl.reasons.slice(0, 3).map((reason, i) => (
                              <li key={i} className="text-xs flex items-start gap-1.5">
                                <ArrowRight className="h-3 w-3 mt-0.5 text-muted-foreground shrink-0" />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="grid sm:grid-cols-2 gap-2 pt-1">
                        {expl.strengths && expl.strengths.length > 0 && (
                          <div className="rounded-md bg-emerald-50/60 border border-emerald-100 p-2">
                            <p className="text-[10px] uppercase font-semibold tracking-wide text-emerald-700 mb-1">
                              Strengths
                            </p>
                            <ul className="space-y-0.5">
                              {expl.strengths.slice(0, 3).map((s, i) => (
                                <li key={i} className="text-xs flex items-start gap-1">
                                  <CheckCircle2 className="h-3 w-3 text-emerald-600 mt-0.5 shrink-0" />
                                  <span>{s}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {expl.concerns && expl.concerns.length > 0 && (
                          <div className="rounded-md bg-amber-50/60 border border-amber-100 p-2">
                            <p className="text-[10px] uppercase font-semibold tracking-wide text-amber-700 mb-1">
                              Concerns
                            </p>
                            <ul className="space-y-0.5">
                              {expl.concerns.slice(0, 3).map((c, i) => (
                                <li key={i} className="text-xs flex items-start gap-1">
                                  <AlertTriangle className="h-3 w-3 text-amber-600 mt-0.5 shrink-0" />
                                  <span>{c}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end pt-1">
                        <Button
                          size="sm"
                          onClick={() => handleApply(r)}
                          disabled={applyingId === r.id}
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
