'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip as RTooltip,
  CartesianGrid, PieChart, Pie, Cell, Legend,
} from 'recharts'
import {
  Users, Building2, BriefcaseBusiness, ClipboardList, Award,
  GraduationCap, ShieldCheck, ShieldAlert, TrendingUp, BarChart3,
} from 'lucide-react'
import {
  StatCard, EmptyState, ErrorState,
} from '@/components/portal/shared/util'
import { useToast } from '@/hooks/use-toast'

interface AdminStats {
  students: number
  universities: number
  companies: number
  opportunities: number
  applications: number
  placements: number
  verifiedCompanies: number
  pendingCompanies: number
}

interface PlacementByCompany { name: string; count: number }
interface ApplicationByStatus { status: string; count: number }

interface DashboardResponse {
  role: string
  stats: AdminStats
  placementByCompany: PlacementByCompany[]
  applicationsByStatus: ApplicationByStatus[]
}

const STATUS_COLORS: Record<string, string> = {
  applied: '#94a3b8',
  shortlisted: '#10b981',
  interview: '#8b5cf6',
  selected: '#059669',
  rejected: '#e11d48',
  withdrawn: '#f59e0b',
}

export function AdminDashboardView() {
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
      if (json.role !== 'admin') throw new Error('Not an admin dashboard')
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

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-4">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error || 'No data'} onRetry={load} />
  }

  const stats = data.stats
  const barData = [...data.placementByCompany]
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  const pieData = data.applicationsByStatus.map((s) => ({
    name: s.status,
    value: s.count,
    color: STATUS_COLORS[s.status] || '#94a3b8',
  }))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Platform-wide overview of academia–industry engagement.
          </p>
        </div>
        <Badge variant="outline" className="self-start sm:self-auto bg-rose-50 text-rose-700 border-rose-200">
          <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Administrator
        </Badge>
      </div>

      {/* Stats grid (8 cards) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Students" value={stats.students} icon={Users} accent="bg-emerald-50 text-emerald-600" />
        <StatCard label="Universities" value={stats.universities} icon={GraduationCap} accent="bg-violet-50 text-violet-600" />
        <StatCard label="Companies" value={stats.companies} icon={Building2} accent="bg-amber-50 text-amber-600" />
        <StatCard label="Opportunities" value={stats.opportunities} icon={BriefcaseBusiness} accent="bg-rose-50 text-rose-600" />
        <StatCard label="Applications" value={stats.applications} icon={ClipboardList} accent="bg-violet-50 text-violet-600" />
        <StatCard label="Placements" value={stats.placements} icon={Award} accent="bg-emerald-50 text-emerald-600" />
        <StatCard
          label="Verified"
          value={stats.verifiedCompanies}
          icon={ShieldCheck}
          accent="bg-emerald-50 text-emerald-600"
          hint="verified companies"
        />
        <StatCard
          label="Pending"
          value={stats.pendingCompanies}
          icon={ShieldAlert}
          accent="bg-amber-50 text-amber-600"
          hint="awaiting review"
        />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Placements by company */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-rose-600" />
              Placements by Company
            </CardTitle>
            <CardDescription>Top 10 employers hiring platform students</CardDescription>
          </CardHeader>
          <CardContent>
            {barData.length === 0 ? (
              <EmptyState
                title="No placements yet"
                description="Once students get placed, this chart will show the breakdown by company."
                icon={Award}
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11 }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <RTooltip
                      cursor={{ fill: 'rgba(244,63,94,0.08)' }}
                      contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                    />
                    <Bar dataKey="count" name="Placements" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Application status pie */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-violet-600" />
              Applications by Status
            </CardTitle>
            <CardDescription>Pipeline distribution</CardDescription>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No applications to chart yet.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={2}
                    >
                      {pieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <RTooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick links */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Admin Quick Links</CardTitle>
          <CardDescription>Jump to other admin modules from the sidebar.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <QuickLink
            icon={ShieldCheck}
            title="Company Verification"
            description={`${stats.pendingCompanies} pending reviews`}
            accent="bg-amber-50 text-amber-700"
          />
          <QuickLink
            icon={Award}
            title="Placements"
            description={`${stats.placements} total placements`}
            accent="bg-emerald-50 text-emerald-700"
          />
          <QuickLink
            icon={BarChart3}
            title="Reports & Analytics"
            description="AI demand trends + skill insights"
            accent="bg-rose-50 text-rose-700"
          />
        </CardContent>
      </Card>
    </div>
  )
}

function QuickLink({
  icon: Icon, title, description, accent,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  accent: string
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border p-3 hover:bg-muted/40 transition-colors">
      <div className={`rounded-md p-2 ${accent}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}
