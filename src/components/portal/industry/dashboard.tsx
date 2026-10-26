'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '@/components/ui/table'
import {
  PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip as RTooltip,
} from 'recharts'
import {
  BriefcaseBusiness, ClipboardList, Award, Users, TrendingUp,
  Calendar, MapPin, Building2,
} from 'lucide-react'
import {
  StatCard, LoadingState, EmptyState, ErrorState,
} from '@/components/portal/shared/util'
import { useToast } from '@/hooks/use-toast'

interface RecentOpportunity {
  id: string
  title: string
  opportunityType: string
  status: string
  _count?: { applications: number }
}

interface Placement {
  id: string
  packageAmount: number | null
  placementDate: string | null
  student: {
    degree: string | null
    cgpa: number | null
    graduationYear: number | null
    university?: { name: string } | null
  } | null
  opportunity: { id: string; title: string } | null
}

interface DashboardStats {
  opportunities: number
  applications: number
  shortlisted: number
  placements: number
}

interface DashboardResponse {
  role: string
  stats: DashboardStats
  recentOpportunities: RecentOpportunity[]
  statusBreakdown: { status: string; count: number }[]
  placements: Placement[]
}

const STATUS_COLORS: Record<string, string> = {
  applied: '#94a3b8',
  shortlisted: '#10b981',
  interview: '#8b5cf6',
  selected: '#059669',
  rejected: '#e11d48',
  withdrawn: '#f59e0b',
}
const STATUS_BADGE: Record<string, string> = {
  applied: 'bg-slate-100 text-slate-700',
  shortlisted: 'bg-emerald-100 text-emerald-700',
  interview: 'bg-violet-100 text-violet-700',
  selected: 'bg-emerald-600 text-white',
  rejected: 'bg-rose-100 text-rose-700',
  withdrawn: 'bg-amber-100 text-amber-700',
}

const TYPE_BADGE: Record<string, string> = {
  internship: 'bg-emerald-100 text-emerald-700',
  job: 'bg-amber-100 text-amber-700',
}
const OPP_STATUS_BADGE: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  published: 'bg-emerald-100 text-emerald-700',
  closed: 'bg-rose-100 text-rose-700',
}

function formatPackage(amount: number | null): string {
  if (!amount || amount <= 0) return '—'
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} LPA`
  return `₹${amount.toLocaleString()}`
}

export function IndustryDashboardView() {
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
      if (json.role !== 'industry') throw new Error('Not an industry dashboard')
      setData(json)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load dashboard'
      setError(msg)
      toast({ title: 'Could not load dashboard', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  if (loading) return <LoadingState label="Loading your dashboard..." />
  if (error || !data) return <ErrorState message={error || 'No data'} onRetry={load} />

  const stats = data.stats
  const pieData = data.statusBreakdown.map((s) => ({
    name: s.status,
    value: s.count,
    color: STATUS_COLORS[s.status] || '#94a3b8',
  }))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Recruiter Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Track your opportunities, applicant pipeline, and placements.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Opportunities" value={stats.opportunities} icon={BriefcaseBusiness} accent="bg-amber-50 text-amber-600" />
        <StatCard label="Applications" value={stats.applications} icon={ClipboardList} accent="bg-emerald-50 text-emerald-600" />
        <StatCard label="Shortlisted" value={stats.shortlisted} icon={Users} accent="bg-violet-50 text-violet-600" />
        <StatCard label="Placements" value={stats.placements} icon={Award} accent="bg-rose-50 text-rose-600" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Recent opportunities */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BriefcaseBusiness className="h-4 w-4 text-amber-600" /> Recent Opportunities
            </CardTitle>
            <CardDescription>Latest roles posted by your company</CardDescription>
          </CardHeader>
          <CardContent>
            {data.recentOpportunities.length === 0 ? (
              <EmptyState
                title="No opportunities yet"
                description="Post your first internship or job to start receiving applications."
                icon={BriefcaseBusiness}
              />
            ) : (
              <div className="max-h-80 overflow-y-auto -mx-2">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role</TableHead>
                      <TableHead className="hidden sm:table-cell">Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Applicants</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recentOpportunities.map((o) => (
                      <TableRow key={o.id}>
                        <TableCell className="font-medium text-sm">{o.title}</TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge className={TYPE_BADGE[o.opportunityType] || 'bg-slate-100 text-slate-700'}>
                            {o.opportunityType}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={OPP_STATUS_BADGE[o.status] || 'bg-slate-100 text-slate-700'}>
                            {o.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{o._count?.applications ?? 0}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Status breakdown pie */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" /> Application Status
            </CardTitle>
            <CardDescription>Distribution across your pipeline</CardDescription>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No applications to chart yet.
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

      {/* Recent placements */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Award className="h-4 w-4 text-violet-600" /> Recent Placements
          </CardTitle>
          <CardDescription>Candidates hired through your opportunities</CardDescription>
        </CardHeader>
        <CardContent>
          {data.placements.length === 0 ? (
            <EmptyState
              title="No placements yet"
              description="When you mark an application as selected, the placement will appear here."
              icon={Award}
            />
          ) : (
            <div className="max-h-80 overflow-y-auto -mx-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead className="hidden sm:table-cell">Role</TableHead>
                    <TableHead className="hidden md:table-cell">University</TableHead>
                    <TableHead>Package</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.placements.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-sm">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium">{p.student?.degree || 'Student'}</span>
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-2.5 w-2.5" />
                            {p.student?.graduationYear ?? '—'}
                            {p.student?.cgpa != null && ` · CGPA ${p.student.cgpa}`}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                        {p.opportunity?.title ?? '—'}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          {p.student?.university?.name ?? '—'}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">
                        <span className="font-medium">{formatPackage(p.packageAmount)}</span>
                        {p.placementDate && (
                          <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-2.5 w-2.5" />
                            {new Date(p.placementDate).toLocaleDateString()}
                          </p>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
