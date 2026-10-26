'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip as RTooltip, CartesianGrid,
} from 'recharts'
import {
  Users, Building2, BookOpen, Layers, Award, IndianRupee, TrendingUp, Calendar,
} from 'lucide-react'
import {
  StatCard, EmptyState, ErrorState,
} from '@/components/portal/shared/util'
import { useMe } from '@/lib/session'
import { useToast } from '@/hooks/use-toast'

interface UniversityStats {
  students: number
  departments: number
  courses: number
  subjects: number
  placements: number
  applications: number
  avgPackage: number
}
interface RecentPlacement {
  id: string
  packageAmount: number | null
  placementDate: string | null
  student: {
    id: string
    enrollmentNumber: string | null
    degree: string | null
  } | null
  company: { id: string; name: string } | null
}
interface DashboardResponse {
  role: string
  stats: UniversityStats
  placementByCompany: Record<string, number>
  recentPlacements: RecentPlacement[]
}

function formatStudentName(s: RecentPlacement['student']): string {
  if (!s) return 'Unknown'
  if (s.enrollmentNumber) return s.enrollmentNumber
  if (s.degree) return `${s.degree} student`
  return 'Unknown'
}

function formatPackage(amount: number | null): string {
  if (!amount || amount <= 0) return '—'
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} LPA`
  return `₹${amount.toLocaleString()}`
}

export function UniversityDashboardView() {
  const { user } = useMe()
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
      if (json.role !== 'university') throw new Error('Not a university dashboard')
      setData(json)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load dashboard'
      setError(msg)
      toast({ title: 'Could not load dashboard', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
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
  const barData = Object.entries(data.placementByCompany)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)

  const uniName = user?.university?.name ?? 'University'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{uniName}</h1>
          <p className="text-sm text-muted-foreground">
            Institutional overview across departments, courses, and placements.
          </p>
        </div>
        <Badge variant="outline" className="self-start sm:self-auto">
          <Building2 className="h-3.5 w-3.5 mr-1" /> University Admin
        </Badge>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatCard label="Students" value={stats.students} icon={Users} accent="bg-emerald-50 text-emerald-600" />
        <StatCard label="Departments" value={stats.departments} icon={Building2} accent="bg-violet-50 text-violet-600" />
        <StatCard label="Courses" value={stats.courses} icon={BookOpen} accent="bg-amber-50 text-amber-600" />
        <StatCard label="Subjects" value={stats.subjects} icon={Layers} accent="bg-emerald-50 text-emerald-600" />
        <StatCard label="Placements" value={stats.placements} icon={Award} accent="bg-rose-50 text-rose-600" />
        <StatCard
          label="Avg Package"
          value={formatPackage(stats.avgPackage)}
          icon={IndianRupee}
          accent="bg-violet-50 text-violet-600"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Placement by company */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              Placements by Company
            </CardTitle>
            <CardDescription>Top employers hiring your students</CardDescription>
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
                  <BarChart data={barData} layout="vertical" margin={{ left: 20, right: 16, top: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      tick={{ fontSize: 11 }}
                      interval={0}
                    />
                    <RTooltip
                      cursor={{ fill: 'rgba(16,185,129,0.08)' }}
                      contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                    />
                    <Bar dataKey="count" name="Placements" fill="#10b981" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent placements */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Award className="h-4 w-4 text-violet-600" />
              Recent Placements
            </CardTitle>
            <CardDescription>Latest hires from your university</CardDescription>
          </CardHeader>
          <CardContent>
            {data.recentPlacements.length === 0 ? (
              <EmptyState
                title="No placements yet"
                description="Recent student placements will appear here."
                icon={Award}
              />
            ) : (
              <div className="max-h-80 overflow-y-auto -mx-2 pr-1">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead className="hidden sm:table-cell">Company</TableHead>
                      <TableHead>Package</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recentPlacements.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium text-sm">
                          {formatStudentName(p.student)}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                          {p.company?.name ?? '—'}
                        </TableCell>
                        <TableCell className="text-sm">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-medium">{formatPackage(p.packageAmount)}</span>
                            {p.placementDate && (
                              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                <Calendar className="h-2.5 w-2.5" />
                                {new Date(p.placementDate).toLocaleDateString()}
                              </span>
                            )}
                          </div>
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
    </div>
  )
}
