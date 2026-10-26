'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import {
  Sparkles, Loader2, Users, Brain, Wand2, Lightbulb,
} from 'lucide-react'
import {
  LoadingState, EmptyState, ErrorState,
} from '@/components/portal/shared/util'
import { CandidateCard } from './candidate-card'
import {
  type CandidateMatch,
} from './shared'

interface OwnOpportunity {
  id: string
  title: string
  opportunityType: string
  status: string
  opportunitySkills?: { skill: { skillName: string }; importance: string }[]
  _count?: { applications: number }
}

interface AiCandidatesResponse {
  matches: CandidateMatch[]
  message?: string
}

interface AppForOpp {
  id: string
  studentId?: string
  student?: { id: string }
}

export function CandidateMatchingView() {
  const { toast } = useToast()
  const [opps, setOpps] = useState<OwnOpportunity[]>([])
  const [loadingOpps, setLoadingOpps] = useState(true)
  const [oppsError, setOppsError] = useState<string | null>(null)
  const [opportunityId, setOpportunityId] = useState<string>('')
  const [analyzing, setAnalyzing] = useState(false)
  const [matches, setMatches] = useState<CandidateMatch[] | null>(null)
  const [emptyMessage, setEmptyMessage] = useState<string | null>(null)
  const [appMap, setAppMap] = useState<Record<string, string>>({})
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const loadOpps = async () => {
    setLoadingOpps(true)
    setOppsError(null)
    try {
      const res = await fetch('/api/industry/opportunities', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const data = await res.json()
      setOpps(data.opportunities || [])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load opportunities'
      setOppsError(msg)
      toast({ title: 'Could not load opportunities', description: msg, variant: 'destructive' })
    } finally {
      setLoadingOpps(false)
    }
  }

  useEffect(() => { loadOpps() }, [])

  const selected = useMemo(
    () => opps.find((o) => o.id === opportunityId) || null,
    [opps, opportunityId],
  )

  const runMatching = async () => {
    if (!opportunityId) {
      toast({ title: 'Select an opportunity first', variant: 'destructive' })
      return
    }
    setAnalyzing(true)
    setMatches(null)
    setEmptyMessage(null)
    try {
      const res = await fetch(`/api/ai/candidates?opportunityId=${encodeURIComponent(opportunityId)}`, {
        method: 'POST',
        cache: 'no-store',
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      const data = (await res.json()) as AiCandidatesResponse
      const sorted = [...(data.matches || [])].sort((a, b) => b.match_score - a.match_score)
      setMatches(sorted)
      if (sorted.length === 0 && data.message) setEmptyMessage(data.message)

      // Build studentId → applicationId lookup for status updates
      try {
        const appsRes = await fetch(`/api/applications?opportunityId=${encodeURIComponent(opportunityId)}`, { cache: 'no-store' })
        if (appsRes.ok) {
          const appsData = await appsRes.json()
          const map: Record<string, string> = {}
          for (const a of (appsData.applications as AppForOpp[]) || []) {
            const sid = a.studentId || a.student?.id
            if (sid) map[sid] = a.id
          }
          setAppMap(map)
        }
      } catch {
        // silent — status update will be disabled but match results still display
      }

      toast({
        title: sorted.length > 0 ? 'AI matching complete' : 'No candidates found',
        description: sorted.length > 0
          ? `${sorted.length} candidate${sorted.length === 1 ? '' : 's'} ranked by AI fit.`
          : (data.message || 'Try another opportunity.'),
      })
    } catch (e) {
      toast({
        title: 'AI matching failed',
        description: e instanceof Error ? e.message : 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setAnalyzing(false)
    }
  }

  const updateApplicationStatus = async (m: CandidateMatch, nextStatus: string) => {
    const appId = appMap[m.student_id]
    if (!appId) {
      toast({
        title: 'Cannot update status',
        description: 'This candidate has not applied to the selected opportunity.',
        variant: 'destructive',
      })
      return
    }
    setUpdatingId(m.student_id)
    try {
      const res = await fetch(`/api/applications/${appId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ applicationStatus: nextStatus }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      toast({
        title: 'Status updated',
        description: `${m.student?.bio || m.student?.degree || 'Candidate'} → ${nextStatus}`,
      })
    } catch (e) {
      toast({
        title: 'Update failed',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setUpdatingId(null)
    }
  }

  if (loadingOpps) return <LoadingState label="Loading your opportunities..." />
  if (oppsError) return <ErrorState message={oppsError} onRetry={loadOpps} />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Users className="h-6 w-6 text-amber-600" />
          AI Candidate Matching
        </h1>
        <p className="text-sm text-muted-foreground">
          Let AI rank applicants for any of your opportunities by semantic fit.
        </p>
      </div>

      {/* AI input panel */}
      <Card className="border-amber-200/60 bg-gradient-to-br from-amber-50 to-emerald-50">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <div className="rounded-md bg-amber-100 text-amber-700 p-1.5">
              <Sparkles className="h-4 w-4" />
            </div>
            Opportunity Selector
          </CardTitle>
          <CardDescription>
            Pick one of your opportunities and let AI rank the candidate pool.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="opp-select">Opportunity</Label>
            <Select
              value={opportunityId}
              onValueChange={(v) => { setOpportunityId(v); setMatches(null); setEmptyMessage(null) }}
            >
              <SelectTrigger id="opp-select" className="w-full">
                <SelectValue placeholder="Select an opportunity..." />
              </SelectTrigger>
              <SelectContent>
                {opps.length === 0 ? (
                  <div className="text-xs text-muted-foreground px-3 py-2">
                    No opportunities yet. Post one first.
                  </div>
                ) : (
                  opps.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.title} · {o._count?.applications ?? 0} applied
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {selected && (
            <div className="rounded-lg border bg-background/70 p-3 space-y-1.5">
              <p className="text-sm font-medium">{selected.title}</p>
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                <Badge className={selected.status === 'published' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'}>
                  {selected.status}
                </Badge>
                <Badge variant="outline">{selected._count?.applications ?? 0} applicants</Badge>
              </div>
              {selected.opportunitySkills && selected.opportunitySkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selected.opportunitySkills.slice(0, 8).map((s, i) => (
                    <Badge
                      key={i}
                      variant="outline"
                      className={
                        s.importance === 'required'
                          ? 'text-[10px] border-rose-200 bg-rose-50 text-rose-700'
                          : 'text-[10px] border-amber-200 bg-amber-50 text-amber-700'
                      }
                    >
                      {s.skill.skillName}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <Button
              onClick={runMatching}
              disabled={!opportunityId || analyzing}
              className="bg-amber-600 hover:bg-amber-700"
            >
              {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              Run AI Candidate Matching
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Analyzing state */}
      {analyzing && (
        <Card>
          <CardContent className="py-12 flex flex-col items-center gap-3 text-center">
            <div className="rounded-full bg-amber-100 p-3">
              <Brain className="h-7 w-7 text-amber-600 animate-pulse" />
            </div>
            <p className="text-sm font-medium">Analyzing applicant profiles with AI...</p>
            <p className="text-xs text-muted-foreground max-w-md">
              We&apos;re reading each candidate&apos;s skills, CGPA, and graduation context, then ranking them by fit for this opportunity.
            </p>
            <div className="w-full max-w-xl space-y-2 mt-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {!analyzing && !matches && !emptyMessage && (
        <EmptyState
          title="No AI analysis yet"
          description="Pick an opportunity above and run AI matching to see ranked candidates with fit reasons, risk factors, and shortlist recommendations."
          icon={Sparkles}
        />
      )}

      {/* No candidates */}
      {!analyzing && emptyMessage && (
        <EmptyState
          title="No candidates found"
          description={emptyMessage}
          icon={Users}
        />
      )}

      {/* Results */}
      {!analyzing && matches && matches.length > 0 && (
        <div className="space-y-3">
          <Card className="border-emerald-200/60 bg-gradient-to-br from-emerald-50/40 to-amber-50/30">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-md bg-emerald-100 text-emerald-700 p-2">
                <Lightbulb className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium">AI ranked {matches.length} candidates</p>
                <p className="text-xs text-muted-foreground">
                  {matches.filter((m) => m.shortlist_recommendation === 'strong').length} strong ·
                  {' '}{matches.filter((m) => m.shortlist_recommendation === 'yes').length} yes ·
                  {' '}{matches.filter((m) => m.shortlist_recommendation === 'maybe').length} maybe ·
                  {' '}{matches.filter((m) => m.shortlist_recommendation === 'no').length} not recommended
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3 max-h-[calc(100vh-260px)] overflow-y-auto pr-1">
            {matches.map((m, idx) => (
              <CandidateCard
                key={m.student_id}
                match={m}
                rank={idx + 1}
                updating={updatingId === m.student_id}
                hasApplication={!!appMap[m.student_id]}
                onShortlist={(mm) => updateApplicationStatus(mm, 'shortlisted')}
                onInterview={(mm) => updateApplicationStatus(mm, 'interview')}
                onSelect={(mm) => updateApplicationStatus(mm, 'selected')}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
