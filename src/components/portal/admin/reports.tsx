'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip as RTooltip,
  CartesianGrid, LineChart, Line, Legend, Cell,
} from 'recharts'
import {
  TrendingUp, Sparkles, Award, BarChart3,
  Building2, ArrowUpRight, ArrowDownRight, Minus, Activity,
} from 'lucide-react'
import {
  EmptyState, ErrorState,
} from '@/components/portal/shared/util'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

interface SkillHistoryPoint { month: string; count: number }
interface SkillHistory { skill: string; industry: string | null; months: SkillHistoryPoint[] }
interface DemandPrediction {
  skill: string
  predicted_demand: number
  trend: 'rising' | 'stable' | 'declining'
  confidence: number
  note?: string
}
interface DemandResponse { history: SkillHistory[]; predictions: DemandPrediction[] }

interface DashboardResponse {
  placementByCompany: Array<{ name: string; count: number }>
  applicationsByStatus: Array<{ status: string; count: number }>
}

const TREND_META: Record<DemandPrediction['trend'], {
  label: string
  badge: string
  Icon: React.ComponentType<{ className?: string }>
  accent: string
}> = {
  rising: { label: 'Rising', badge: 'bg-emerald-100 text-emerald-700', Icon: ArrowUpRight, accent: 'text-emerald-600' },
  stable: { label: 'Stable', badge: 'bg-slate-100 text-slate-700', Icon: Minus, accent: 'text-slate-500' },
  declining: { label: 'Declining', badge: 'bg-rose-100 text-rose-700', Icon: ArrowDownRight, accent: 'text-rose-600' },
}

const SKILL_COLORS = ['#f43f5e', '#10b981', '#8b5cf6', '#f59e0b', '#06b6d4', '#ec4899', '#84cc16', '#14b8a6']

const FUNNEL_ORDER = ['applied', 'shortlisted', 'interview', 'selected', 'rejected', 'withdrawn']
const FUNNEL_COLORS: Record<string, string> = {
  applied: '#94a3b8',
  shortlisted: '#10b981',
  interview: '#8b5cf6',
  selected: '#059669',
  rejected: '#e11d48',
  withdrawn: '#f59e0b',
}

export function AdminReportsView() {
  const { toast } = useToast()
  const [demand, setDemand] = useState<DemandResponse | null>(null)
  const [dash, setDash] = useState<DashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [dRes, dashRes] = await Promise.all([
        fetch('/api/ai/demand', { cache: 'no-store' }),
        fetch('/api/dashboard', { cache: 'no-store' }),
      ])
      if (!dRes.ok) throw new Error(`Demand fetch failed (${dRes.status})`)
      const dJson = (await dRes.json()) as DemandResponse
      setDemand(dJson)
      if (dashRes.ok) {
        const dashJson = (await dashRes.json()) as DashboardResponse & { role?: string }
        setDash({
          placementByCompany: dashJson.placementByCompany || [],
          applicationsByStatus: dashJson.applicationsByStatus || [],
        })
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load reports'
      setError(msg)
      toast({ title: 'Could not load reports', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
        <Skeleton className="h-64" />
        <div className="grid lg:grid-cols-2 gap-4">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    )
  }

  if (error || !demand) {
    return <ErrorState message={error || 'No data'} onRetry={load} />
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports &amp; Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Skill demand trends, AI predictions, and platform-wide hiring insights.
        </p>
      </div>

      {/* AI Predictions panel */}
      <AIPredictionsPanel predictions={demand.predictions} />

      {/* Skill demand trends */}
      <SkillDemandChart history={demand.history} />

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Top companies by placements */}
        <TopCompaniesChart data={dash?.placementByCompany || []} />

        {/* Application funnel */}
        <ApplicationFunnelChart data={dash?.applicationsByStatus || []} />
      </div>
    </div>
  )
}

function AIPredictionsPanel({ predictions }: { predictions: DemandPrediction[] }) {
  const sorted = [...predictions].sort((a, b) => b.predicted_demand - a.predicted_demand)

  return (
    <Card className="border-rose-200 bg-gradient-to-br from-rose-50 to-amber-50">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <div className="rounded-md bg-white/70 p-1.5 text-rose-600">
            <Sparkles className="h-4 w-4" />
          </div>
          AI Demand Predictions
          <Badge variant="outline" className="bg-white/70 border-rose-200 text-rose-700">
            Next month forecast
          </Badge>
        </CardTitle>
        <CardDescription>
          Predicted skill demand for the upcoming month, powered by the AI forecasting module.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {sorted.length === 0 ? (
          <EmptyState
            title="No predictions yet"
            description="AI demand predictions will appear here once the forecasting model runs."
            icon={TrendingUp}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {sorted.map((p) => {
              const meta = TREND_META[p.trend] || TREND_META.stable
              const conf = Math.round((p.confidence ?? 0) * 100)
              return (
                <div
                  key={p.skill}
                  className="rounded-lg bg-white/80 backdrop-blur border border-white p-4 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-sm truncate">{p.skill}</p>
                    <Badge className={meta.badge}>
                      <meta.Icon className="h-3 w-3 mr-0.5" />
                      {meta.label}
                    </Badge>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className={cn('text-2xl font-bold', meta.accent)}>
                      {p.predicted_demand}
                    </span>
                    <span className="text-[10px] text-muted-foreground">predicted openings</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full',
                          p.trend === 'rising' ? 'bg-emerald-500'
                            : p.trend === 'declining' ? 'bg-rose-500'
                            : 'bg-slate-400',
                        )}
                        style={{ width: `${Math.max(4, Math.min(100, conf))}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground">{conf}% conf.</span>
                  </div>
                  {p.note && (
                    <p className="text-[11px] text-muted-foreground italic leading-snug">
                      &ldquo;{p.note}&rdquo;
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function SkillDemandChart({ history }: { history: SkillHistory[] }) {
  // Aggregate by skill across industries (sum counts per month per skill)
  const aggregated = useMemo(() => {
    const skillMap = new Map<string, Map<string, number>>()
    for (const h of history) {
      if (!skillMap.has(h.skill)) skillMap.set(h.skill, new Map())
      const m = skillMap.get(h.skill)!
      for (const pt of h.months) m.set(pt.month, (m.get(pt.month) ?? 0) + pt.count)
    }
    const totals: Array<{ skill: string; total: number }> = []
    for (const [skill, months] of skillMap.entries()) {
      let total = 0
      for (const v of months.values()) total += v
      totals.push({ skill, total })
    }
    totals.sort((a, b) => b.total - a.total)
    const topSkills = totals.slice(0, 6).map((t) => t.skill)
    const allMonths = new Set<string>()
    for (const s of topSkills) for (const k of skillMap.get(s)!.keys()) allMonths.add(k)
    const chartData = Array.from(allMonths).sort().map((m) => {
      const row: Record<string, string | number> = { month: m }
      for (const s of topSkills) row[s] = skillMap.get(s)?.get(m) ?? 0
      return row
    })
    return { topSkills, chartData }
  }, [history])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Activity className="h-4 w-4 text-rose-600" />
          Skill Demand Trends
        </CardTitle>
        <CardDescription>
          Historical monthly demand for top skills (aggregated across industries).
        </CardDescription>
      </CardHeader>
      <CardContent>
        {aggregated.topSkills.length === 0 ? (
          <EmptyState
            title="No demand data"
            description="Skill demand observations will appear here once available."
            icon={Activity}
          />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={aggregated.chartData} margin={{ left: 4, right: 16, top: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <RTooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {aggregated.topSkills.map((s, idx) => (
                  <Line
                    key={s}
                    type="monotone"
                    dataKey={s}
                    stroke={SKILL_COLORS[idx % SKILL_COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                    activeDot={{ r: 4 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function TopCompaniesChart({ data }: { data: Array<{ name: string; count: number }> }) {
  const sorted = useMemo(() => [...data].sort((a, b) => b.count - a.count).slice(0, 10), [data])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Building2 className="h-4 w-4 text-amber-600" />
          Top Companies by Placements
        </CardTitle>
        <CardDescription>Top 10 employers hiring platform students</CardDescription>
      </CardHeader>
      <CardContent>
        {sorted.length === 0 ? (
          <EmptyState title="No placements" description="Top companies will appear here once placements exist." icon={Award} />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sorted} layout="vertical" margin={{ left: 16, right: 16, top: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tick={{ fontSize: 11 }}
                  interval={0}
                />
                <RTooltip
                  cursor={{ fill: 'rgba(245,158,11,0.08)' }}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="count" name="Placements" fill="#f59e0b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ApplicationFunnelChart({ data }: { data: Array<{ status: string; count: number }> }) {
  const ordered = useMemo(() => {
    const map = new Map(data.map((d) => [d.status, d.count]))
    return FUNNEL_ORDER
      .filter((s) => map.has(s))
      .map((s) => ({ status: s, count: map.get(s) ?? 0 }))
      .concat(data.filter((d) => !FUNNEL_ORDER.includes(d.status)))
  }, [data])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-violet-600" />
          Application Funnel
        </CardTitle>
        <CardDescription>Application distribution by status across the platform</CardDescription>
      </CardHeader>
      <CardContent>
        {ordered.length === 0 ? (
          <EmptyState title="No applications" description="Application funnel will appear here once applications exist." icon={BarChart3} />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ordered} margin={{ left: 4, right: 16, top: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <RTooltip
                  cursor={{ fill: 'rgba(139,92,246,0.08)' }}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="count" name="Applications" radius={[4, 4, 0, 0]}>
                  {ordered.map((entry, idx) => (
                    <Cell key={idx} fill={FUNNEL_COLORS[entry.status] || '#94a3b8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
