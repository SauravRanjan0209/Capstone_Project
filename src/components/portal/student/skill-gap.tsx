'use client'

import { useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import {
  RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis,
} from 'recharts'
import {
  Target, Loader2, Sparkles, CheckCircle2, AlertTriangle, Lightbulb,
  Clock, TrendingUp, ChevronRight,
} from 'lucide-react'

interface StrengthItem { skill: string; proficiency: string; note: string }
interface GapItem {
  skill: string
  required_level: string
  current_level: string
  gap_severity: 'low' | 'medium' | 'high'
  recommendation: string
}
interface SkillGapResult {
  target_role: string
  overall_readiness: number
  strengths: StrengthItem[]
  gaps: GapItem[]
  suggested_actions: string[]
  estimated_weeks_to_close: number
}

const ROLE_SUGGESTIONS = [
  'Software Engineer',
  'Full Stack Developer',
  'Data Scientist',
  'ML Engineer',
  'DevOps Engineer',
  'Backend Developer',
  'Frontend Developer',
  'Cloud Engineer',
  'Mobile Developer',
  'Product Manager',
]

const SEVERITY_BADGE: Record<string, string> = {
  low: 'bg-emerald-100 text-emerald-700',
  medium: 'bg-amber-100 text-amber-700',
  high: 'bg-rose-100 text-rose-700',
}

export function SkillGapView() {
  const { toast } = useToast()
  const [targetRole, setTargetRole] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<SkillGapResult | null>(null)
  const [showSuggestions, setShowSuggestions] = useState(false)

  const handleAnalyze = async () => {
    if (targetRole.trim().length < 2) {
      toast({ title: 'Enter a target role', variant: 'destructive' })
      return
    }
    setAnalyzing(true)
    setResult(null)
    try {
      const res = await fetch('/api/ai/skill-gap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ targetRole: targetRole.trim() }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      const data = await res.json()
      setResult(data.analysis as SkillGapResult)
      toast({
        title: 'Skill gap analysis complete',
        description: `Readiness: ${Math.round(data.analysis.overall_readiness)}%`,
      })
    } catch (e) {
      toast({
        title: 'Analysis failed',
        description: e instanceof Error ? e.message : 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setAnalyzing(false)
    }
  }

  const readiness = result?.overall_readiness ?? 0
  const readinessColor =
    readiness >= 75 ? '#059669' :
    readiness >= 50 ? '#7c3aed' :
    readiness >= 30 ? '#d97706' :
    '#e11d48'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Skill Gap Analysis</h1>
        <p className="text-sm text-muted-foreground">
          Pick a target role and let AI compare your current skills to its requirements.
        </p>
      </div>

      {/* AI input */}
      <Card className="border-emerald-200/60 bg-gradient-to-br from-emerald-50/50 via-white to-violet-50/40">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <div className="rounded-md bg-emerald-100 text-emerald-700 p-1.5">
              <Target className="h-4 w-4" />
            </div>
            Target Role
          </CardTitle>
          <CardDescription>Type a role or pick from common suggestions.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Input
                placeholder="e.g. Machine Learning Engineer"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && targetRole.trim().length >= 2) {
                    handleAnalyze()
                  }
                }}
              />
              {showSuggestions && targetRole.trim().length > 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-md border bg-background shadow-md max-h-60 overflow-y-auto">
                  {ROLE_SUGGESTIONS
                    .filter((r) => r.toLowerCase().includes(targetRole.toLowerCase()))
                    .slice(0, 6)
                    .map((r) => (
                      <button
                        key={r}
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); setTargetRole(r); setShowSuggestions(false) }}
                        className="w-full text-left px-3 py-1.5 text-sm hover:bg-muted flex items-center gap-2"
                      >
                        <Target className="h-3 w-3 text-muted-foreground" />
                        {r}
                      </button>
                    ))}
                </div>
              )}
            </div>
            <Button onClick={handleAnalyze} disabled={analyzing || targetRole.trim().length < 2}>
              {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Analyze Gap
            </Button>
          </div>
          {/* Always-visible clickable suggestion chips */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className="text-xs text-muted-foreground self-center mr-1">Quick pick:</span>
            {ROLE_SUGGESTIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => { setTargetRole(r); }}
                className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                  targetRole === r
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background hover:bg-muted border-muted-foreground/30 hover:border-primary/50'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Analyzing state */}
      {analyzing && !result && (
        <Card>
          <CardContent className="py-12 flex flex-col items-center gap-3 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
            <p className="text-sm text-muted-foreground">
              AI is comparing your skills to {targetRole} requirements...
            </p>
            <Skeleton className="h-48 w-full max-w-xl" />
          </CardContent>
        </Card>
      )}

      {/* Result */}
      {result && !analyzing && (
        <div className="space-y-4">
          {/* Readiness gauge */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                  Readiness for {result.target_role}
                </span>
                <Badge variant="outline" className="text-xs">
                  <Clock className="h-3 w-3 mr-1" />
                  ~{result.estimated_weeks_to_close} weeks to close gaps
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="h-44 w-44 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart
                      innerRadius="70%"
                      outerRadius="100%"
                      data={[{ name: 'readiness', value: readiness, fill: readinessColor }]}
                      startAngle={90}
                      endAngle={-270}
                    >
                      <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                      <RadialBar background dataKey="value" cornerRadius={10} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                </div>
                <div className="text-center md:text-left space-y-1">
                  <p className="text-5xl font-bold" style={{ color: readinessColor }}>
                    {Math.round(readiness)}%
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Overall readiness for {result.target_role}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-2 justify-center md:justify-start">
                    <Badge className="bg-emerald-100 text-emerald-700">
                      {result.strengths?.length || 0} strengths
                    </Badge>
                    <Badge className="bg-amber-100 text-amber-700">
                      {result.gaps?.length || 0} gaps
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-4">
            {/* Strengths */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Strengths
                </CardTitle>
                <CardDescription>Skills you already bring to this role.</CardDescription>
              </CardHeader>
              <CardContent>
                {result.strengths?.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-3 text-center">
                    No matching strengths identified.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {result.strengths?.map((s, i) => (
                      <div key={i} className="border-l-2 border-emerald-300 pl-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium">{s.skill}</p>
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {s.proficiency}
                          </Badge>
                        </div>
                        {s.note && (
                          <p className="text-xs text-muted-foreground mt-0.5">{s.note}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Gaps */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Gaps to Close
                </CardTitle>
                <CardDescription>Where you fall short of the role&apos;s requirements.</CardDescription>
              </CardHeader>
              <CardContent>
                {result.gaps?.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-3 text-center">
                    No significant gaps detected — you&apos;re well-positioned!
                  </p>
                ) : (
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {result.gaps?.map((g, i) => (
                      <div key={i} className="border-l-2 border-amber-300 pl-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium">{g.skill}</p>
                          <Badge className={SEVERITY_BADGE[g.gap_severity] || 'bg-slate-100 text-slate-700'}>
                            {g.gap_severity}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Need <strong>{g.required_level}</strong> · you have{' '}
                          <strong>{g.current_level || 'none'}</strong>
                        </p>
                        {g.recommendation && (
                          <p className="text-xs text-muted-foreground mt-1 italic">
                            {g.recommendation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Suggested actions */}
          {result.suggested_actions && result.suggested_actions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-amber-600" />
                  Suggested Action Plan
                </CardTitle>
                <CardDescription>A prioritized, week-by-week roadmap.</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="space-y-2">
                  {result.suggested_actions.map((action, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div className="rounded-full bg-violet-100 text-violet-700 h-6 w-6 shrink-0 flex items-center justify-center text-xs font-semibold">
                        {i + 1}
                      </div>
                      <p className="text-sm pt-0.5">{action}</p>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground mt-1 ml-auto shrink-0" />
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
