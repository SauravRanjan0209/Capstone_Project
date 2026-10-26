'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '@/components/ui/table'
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from '@/components/ui/accordion'
import {
  Users, Search, GraduationCap, BookOpen, Briefcase, Award, MapPin, Hash, Layers,
} from 'lucide-react'
import { useMe } from '@/lib/session'
import { useToast } from '@/hooks/use-toast'
import { LoadingState, ErrorState, EmptyState } from '@/components/portal/shared/util'

interface StudentSkill {
  proficiency: string
  skill: { id: string; skillName: string; category: string | null }
}
interface StudentRow {
  id: string
  enrollmentNumber: string | null
  degree: string | null
  graduationYear: number | null
  cgpa: number | null
  bio: string | null
  location: string | null
  university: { id: string; name: string }
  department: { id: string; name: string } | null
  skills: StudentSkill[]
  _count: { applications: number; placements: number }
}

const PROF_BADGE: Record<string, string> = {
  beginner: 'bg-slate-100 text-slate-700',
  intermediate: 'bg-sky-100 text-sky-700',
  advanced: 'bg-violet-100 text-violet-700',
  expert: 'bg-emerald-100 text-emerald-700',
}

function formatCgpa(cgpa: number | null): string {
  if (cgpa == null) return '—'
  return cgpa.toFixed(2)
}

function formatStudentLabel(s: StudentRow): string {
  return s.enrollmentNumber || s.degree || 'Unknown student'
}

export function UniversityStudentsView() {
  const { user } = useMe()
  const { toast } = useToast()
  const [students, setStudents] = useState<StudentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/students', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const data = await res.json()
      setStudents(data.students || [])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load students'
      setError(msg)
      toast({ title: 'Could not load students', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return students
    return students.filter((s) => {
      const hay = [
        s.enrollmentNumber,
        s.degree,
        s.bio,
        s.location,
        s.department?.name,
      ].filter(Boolean).join(' ').toLowerCase()
      return hay.includes(q)
    })
  }, [students, search])

  if (loading) return <LoadingState label="Loading students..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  const uniName = user?.university?.name ?? 'Your University'

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Students</h1>
          <p className="text-sm text-muted-foreground">
            Browse students enrolled at <span className="font-medium text-foreground">{uniName}</span>.
          </p>
        </div>
        <Badge variant="outline" className="self-start sm:self-auto">
          <Users className="h-3.5 w-3.5 mr-1" />
          {students.length} total
        </Badge>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, enrollment #, degree, department, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title={search ? 'No matching students' : 'No students enrolled'}
          description={
            search
              ? 'Try a different search term.'
              : 'Students associated with your university will appear here.'
          }
          icon={Users}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Students</CardTitle>
            <CardDescription>Expand a row to view full profile and skills.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-h-[28rem] overflow-y-auto -mx-2">
              <Accordion type="single" collapsible>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead className="hidden sm:table-cell">Department</TableHead>
                      <TableHead>CGPA</TableHead>
                      <TableHead className="hidden md:table-cell">Skills</TableHead>
                      <TableHead className="hidden md:table-cell">Apps</TableHead>
                      <TableHead>Placed</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((s) => (
                      <TableRow key={s.id} className="hover:bg-muted/40">
                        <TableCell colSpan={6} className="p-0">
                          <AccordionItem value={s.id} className="border-0">
                            <AccordionTrigger className="hover:no-underline py-3 px-4 align-top">
                              <div className="flex items-center gap-3 text-left flex-1 pr-4">
                                <div className="rounded-md bg-emerald-50 text-emerald-600 p-2 shrink-0">
                                  <GraduationCap className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-sm truncate">{formatStudentLabel(s)}</p>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {s.degree || 'No degree'}
                                    {s.graduationYear && ` • Class of ${s.graduationYear}`}
                                    {s.enrollmentNumber && ` • ${s.enrollmentNumber}`}
                                  </p>
                                </div>
                              </div>
                              <div className="hidden sm:flex items-center gap-3 text-xs text-muted-foreground">
                                <span>{s.department?.name ?? '—'}</span>
                              </div>
                              <div className="text-sm font-medium tabular-nums w-16 text-center">
                                {formatCgpa(s.cgpa)}
                              </div>
                              <div className="hidden md:block text-center text-xs w-16">
                                <Badge variant="outline">{s.skills.length}</Badge>
                              </div>
                              <div className="hidden md:block text-center text-xs w-16">
                                <Badge variant="outline">{s._count.applications}</Badge>
                              </div>
                              <div className="text-center text-xs w-16">
                                {s._count.placements > 0 ? (
                                  <Badge className="bg-emerald-100 text-emerald-700">
                                    {s._count.placements}
                                  </Badge>
                                ) : (
                                  <span className="text-muted-foreground text-xs">—</span>
                                )}
                              </div>
                            </AccordionTrigger>
                            <AccordionContent className="pb-4 px-4">
                              <StudentDetail student={s} />
                            </AccordionContent>
                          </AccordionItem>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Accordion>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function StudentDetail({ student }: { student: StudentRow }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-4 space-y-4">
      {/* Bio & contact */}
      <div className="grid sm:grid-cols-2 gap-3 text-sm">
        <div className="space-y-1.5">
          {student.bio && (
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Bio</p>
              <p className="text-foreground/90 leading-relaxed">{student.bio}</p>
            </div>
          )}
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
            <span>{student.degree || 'No degree set'}</span>
          </div>
          {student.department && (
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-muted-foreground" />
              <span>{student.department.name}</span>
            </div>
          )}
          {student.location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span>{student.location}</span>
            </div>
          )}
          {student.enrollmentNumber && (
            <div className="flex items-center gap-2">
              <Hash className="h-4 w-4 text-muted-foreground" />
              <span>{student.enrollmentNumber}</span>
            </div>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-md bg-violet-50 text-violet-700 p-2">
            <p className="text-[10px] uppercase tracking-wide opacity-80">CGPA</p>
            <p className="font-bold mt-0.5">{formatCgpa(student.cgpa)}</p>
          </div>
          <div className="rounded-md bg-amber-50 text-amber-700 p-2">
            <p className="text-[10px] uppercase tracking-wide opacity-80">Apps</p>
            <p className="font-bold mt-0.5">{student._count.applications}</p>
          </div>
          <div className="rounded-md bg-emerald-50 text-emerald-700 p-2">
            <p className="text-[10px] uppercase tracking-wide opacity-80">Placed</p>
            <p className="font-bold mt-0.5">{student._count.placements}</p>
          </div>
        </div>
      </div>

      {/* Skills */}
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1">
          <Layers className="h-3 w-3" /> Skills ({student.skills.length})
        </p>
        {student.skills.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">
            No skills on profile yet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
            {student.skills.map((sk, i) => (
              <Badge
                key={`${sk.skill.id}-${i}`}
                variant="outline"
                className={`text-[11px] ${PROF_BADGE[sk.proficiency] || 'bg-slate-100 text-slate-700'}`}
              >
                {sk.skill.skillName}
                <span className="opacity-60">· {sk.proficiency}</span>
                {sk.skill.category && (
                  <span className="opacity-50">· {sk.skill.category}</span>
                )}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Footer quick icons */}
      <div className="flex flex-wrap gap-2 pt-1 border-t">
        {student.graduationYear && (
          <Badge variant="outline" className="text-[10px] gap-1">
            <Award className="h-3 w-3" /> Class of {student.graduationYear}
          </Badge>
        )}
        <Badge variant="outline" className="text-[10px] gap-1">
          <Briefcase className="h-3 w-3" /> {student._count.applications} application{student._count.applications === 1 ? '' : 's'}
        </Badge>
        {student._count.placements > 0 && (
          <Badge variant="outline" className="text-[10px] gap-1 text-emerald-700 border-emerald-200">
            <Award className="h-3 w-3" /> {student._count.placements} placement{student._count.placements === 1 ? '' : 's'}
          </Badge>
        )}
      </div>
    </div>
  )
}
