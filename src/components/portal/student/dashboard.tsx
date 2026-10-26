'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '@/components/ui/table'
import {
  PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip as RTooltip,
} from 'recharts'
import {
  ClipboardList, Sparkles, Layers, Award, FileText, CheckCircle2,
  ArrowRight, Building2, TrendingUp,
} from 'lucide-react'
import { StatCard, LoadingState, EmptyState, ErrorState } from '@/components/portal/shared/util'
import { useToast } from '@/hooks/use-toast'

// --------- types matching /api/dashboard response ---------
interface DashboardStats {
  applications: number
  recommendations: number
  placements: number
  skills: number
  resumes: number
  assessments: number
  statusBreakdown: Record<string, number>
}
interface RecentApp {
  id: string
  applicationStatus: string
  appliedAt: string
  matchScore: number | null
  opportunity: {
    id: string
    title: string
    opportunityType: string
    location: string | null
    company: { id: string; name: string } | null
  }
}
interface Recommendation {
  id: string
  matchScore: number | null
  explanation: string | null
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
interface DashboardResponse {
  role: string
  stats: DashboardStats
  recentApplications: RecentApp[]
  recommendations: Recommendation[]
  placements: unknown[]
}

const STATUS_COLORS: Record<string, string> = {
  applied: '#94a3b8',
  shortlisted: '#10b981',
  interview: '#8b5cf6',
  selected: '#059669',
  rejected: '#e11d48',
  withdrawn: '#f59e0b',
}
const STATUS_BADGE_CLASS: Record<string, string> = {
  applied: 'bg-slate-100 text-slate-700',
  shortlisted: 'bg-emerald-100 text-emerald-700',
  interview: 'bg-violet-100 text-violet-700',
  selected: 'bg-emerald-600 text-white',
  rejected: 'bg-rose-100 text-rose-700',
  withdrawn: 'bg-amber-100 text-amber-700',
}

export function DashboardView({ onNavigate }: { onNavigate?: (v: string) => void }) {
  const { toast } = useToast()
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/dashboard', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const json = (await res.json()) as DashboardResponse
      if (json.role !== 'student') throw new Error('Not a student dashboard')
      setData(json)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard')
      toast({ title: 'Could not load dashboard', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  if (loading) return <LoadingState label="Loading your dashboard..." />
  if (error || !data) return <ErrorState message={error || 'No data'} onRetry={load} />

  const stats = data.stats
  const pieData = Object.entries(stats.statusBreakdown).map(([name, value]) => ({
    name, value, color: STATUS_COLORS[name] || '#94a3b8',
  }))
  const topRecs = [...data.recommendations]
    .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0))
    .slice(0, 3)

  const goTo = (v: string) => onNavigate?.(v)

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back 👋</h1>
          <p className="text-sm text-muted-foreground">
            Here&apos;s your career progress at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => goTo('student-opportunities')}>
            <ClipboardList className="h-4 w-4" /> Browse opportunities
          </Button>
          <Button size="sm" onClick={() => goTo('student-recommendations')}>
            <Sparkles className="h-4 w-4" /> AI Recommendations
          </Button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatCard label="Applications" value={stats.applications} icon={ClipboardList} accent="bg-amber-50 text-amber-600" />
        <StatCard label="Recommendations" value={stats.recommendations} icon={Sparkles} accent="bg-emerald-50 text-emerald-600" />
        <StatCard label="Skills" value={stats.skills} icon={Layers} accent="bg-violet-50 text-violet-600" />
        <StatCard label="Placements" value={stats.placements} icon={Award} accent="bg-rose-50 text-rose-600" />
        <StatCard label="Resumes" value={stats.resumes} icon={FileText} accent="bg-amber-50 text-amber-600" />
        <StatCard label="Assessments" value={stats.assessments} icon={CheckCircle2} accent="bg-emerald-50 text-emerald-600" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Recent Applications */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Recent Applications</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => goTo('student-applications')}>
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            {data.recentApplications.length === 0 ? (
              <EmptyState
                title="No applications yet"
                description="Browse open internships and jobs, then apply with one click."
                icon={ClipboardList}
                action={
                  <Button size="sm" onClick={() => goTo('student-opportunities')}>
                    Find opportunities
                  </Button>
                }
              />
            ) : (
              <div className="max-h-80 overflow-y-auto -mx-2">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role</TableHead>
                      <TableHead className="hidden sm:table-cell">Company</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden sm:table-cell">Applied</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recentApplications.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">{a.opportunity?.title}</TableCell>
                        <TableCell className="hidden sm:table-cell text-muted-foreground">
                          {a.opportunity?.company?.name ?? '—'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={STATUS_BADGE_CLASS[a.applicationStatus] || 'bg-slate-100 text-slate-700'}>
                            {a.applicationStatus}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                          {new Date(a.appliedAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Status breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" /> Application Status
            </CardTitle>
            <CardDescription>Distribution of your applications</CardDescription>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No applications to chart.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>
                      {pieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <RTooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top recommendations */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600" /> Top AI Recommendations
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={() => goTo('student-recommendations')}>
            See all <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent>
          {topRecs.length === 0 ? (
            <EmptyState
              title="No recommendations yet"
              description="Generate fresh AI recommendations tailored to your skill profile."
              icon={Sparkles}
              action={
                <Button size="sm" onClick={() => goTo('student-recommendations')}>
                  Generate now
                </Button>
              }
            />
          ) : (
            <div className="grid md:grid-cols-3 gap-3">
              {topRecs.map((r) => {
                const score = Math.round(r.matchScore ?? 0)
                return (
                  <Card key={r.id} className="border-emerald-200/60 bg-gradient-to-br from-emerald-50/60 to-violet-50/40">
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold leading-tight">{r.opportunity?.title}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Building2 className="h-3 w-3" />
                            {r.opportunity?.company?.name ?? 'Unknown'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-emerald-700">{score}</p>
                          <p className="text-[10px] text-muted-foreground -mt-1">match</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="outline" className="text-[10px]">{r.opportunity?.opportunityType}</Badge>
                        {r.opportunity?.location && (
                          <Badge variant="outline" className="text-[10px]">{r.opportunity.location}</Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
