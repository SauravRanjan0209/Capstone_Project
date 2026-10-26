'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Card, CardContent,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from '@/components/ui/accordion'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import {
  Plus, Loader2, BookOpen, Layers, Clock, Building2, Sparkles,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { LoadingState, ErrorState, EmptyState } from '@/components/portal/shared/util'

interface SubjectSkillInline {
  skill: { id: string; skillName: string; category: string | null }
  coverageLevel: string
  mappingScore: number | null
}
interface SubjectInline {
  id: string
  subjectName: string
  subjectCode: string | null
  semester: number | null
  subjectSkills: SubjectSkillInline[]
}
interface CourseRow {
  id: string
  courseName: string
  courseCode: string | null
  durationYears: number | null
  department: { id: string; name: string }
  subjects: SubjectInline[]
}
interface DepartmentOption { id: string; name: string }

const COVERAGE_BADGE: Record<string, string> = {
  basic: 'bg-slate-100 text-slate-700',
  intermediate: 'bg-sky-100 text-sky-700',
  advanced: 'bg-violet-100 text-violet-700',
}

export function CoursesView() {
  const { toast } = useToast()
  const [courses, setCourses] = useState<CourseRow[]>([])
  const [departments, setDepartments] = useState<DepartmentOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deptFilter, setDeptFilter] = useState<string>('all')

  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState({
    departmentId: '',
    courseName: '',
    courseCode: '',
    durationYears: '4',
  })
  const [creating, setCreating] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [cRes, dRes] = await Promise.all([
        fetch('/api/university/courses', { cache: 'no-store' }),
        fetch('/api/university/departments', { cache: 'no-store' }),
      ])
      if (!cRes.ok) throw new Error(`Courses failed (${cRes.status})`)
      const cJson = await cRes.json()
      const dJson = dRes.ok ? await dRes.json() : { departments: [] }
      setCourses(cJson.courses || [])
      setDepartments(dJson.departments || [])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load courses'
      setError(msg)
      toast({ title: 'Could not load courses', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filteredCourses = useMemo(() => {
    if (deptFilter === 'all') return courses
    return courses.filter((c) => c.department.id === deptFilter)
  }, [courses, deptFilter])

  const handleCreate = async () => {
    if (!form.departmentId) {
      toast({ title: 'Select a department', variant: 'destructive' })
      return
    }
    if (!form.courseName.trim()) {
      toast({ title: 'Course name required', variant: 'destructive' })
      return
    }
    setCreating(true)
    try {
      const res = await fetch('/api/university/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          departmentId: form.departmentId,
          courseName: form.courseName.trim(),
          courseCode: form.courseCode.trim() || undefined,
          durationYears: form.durationYears ? Number(form.durationYears) : undefined,
        }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      toast({ title: 'Course created', description: form.courseName.trim() })
      setForm({ departmentId: '', courseName: '', courseCode: '', durationYears: '4' })
      setAddOpen(false)
      await load()
    } catch (e) {
      toast({
        title: 'Could not create course',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setCreating(false)
    }
  }

  if (loading) return <LoadingState label="Loading courses..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Courses</h1>
          <p className="text-sm text-muted-foreground">
            Browse and create courses. Expand a course to see its subjects and mapped skills.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add Course
        </Button>
      </div>

      {/* Filter bar */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 flex-1">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground whitespace-nowrap">Filter by department:</span>
            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger className="w-full sm:w-64">
                <SelectValue placeholder="All departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All departments</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Badge variant="outline" className="self-start sm:self-auto">
            {filteredCourses.length} course{filteredCourses.length === 1 ? '' : 's'}
          </Badge>
        </CardContent>
      </Card>

      {/* Course list */}
      {filteredCourses.length === 0 ? (
        <EmptyState
          title="No courses found"
          description={deptFilter === 'all'
            ? 'Create your first course to start adding subjects.'
            : 'No courses in this department yet. Try another filter or add a new course.'}
          icon={BookOpen}
          action={
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> Add Course
            </Button>
          }
        />
      ) : (
        <Accordion type="multiple" className="space-y-3">
          {filteredCourses.map((c) => (
            <AccordionItem
              key={c.id}
              value={c.id}
              className="border rounded-lg px-4 bg-card"
            >
              <AccordionTrigger className="hover:no-underline py-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-left flex-1 pr-4">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div className="rounded-md bg-amber-50 text-amber-600 p-2 shrink-0">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{c.courseName}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {c.department.name}
                        {c.courseCode && ` • ${c.courseCode}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {c.durationYears && (
                      <Badge variant="outline" className="text-[10px] gap-1">
                        <Clock className="h-3 w-3" />
                        {c.durationYears} yr
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-[10px] gap-1">
                      <Layers className="h-3 w-3" />
                      {c.subjects.length} subjects
                    </Badge>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
                {c.subjects.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-3 text-center">
                    No subjects in this course yet. Add subjects from the Subjects view.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {c.subjects.map((s) => (
                      <div key={s.id} className="border rounded-md p-3 bg-muted/30">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">
                              {s.subjectName}
                              {s.subjectCode && (
                                <span className="text-muted-foreground font-normal"> • {s.subjectCode}</span>
                              )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {s.semester ? `Semester ${s.semester}` : 'No semester set'}
                              {' • '}
                              {s.subjectSkills.length} mapped skill{s.subjectSkills.length === 1 ? '' : 's'}
                            </p>
                          </div>
                        </div>
                        {s.subjectSkills.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {s.subjectSkills.map((ss) => (
                              <Badge
                                key={ss.skill.id}
                                variant="outline"
                                className={`text-[10px] gap-1 ${COVERAGE_BADGE[ss.coverageLevel] || 'bg-slate-100 text-slate-700'}`}
                              >
                                <Sparkles className="h-2.5 w-2.5" />
                                {ss.skill.skillName}
                                <span className="opacity-60">· {ss.coverageLevel}</span>
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      {/* Add course dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Course</DialogTitle>
            <DialogDescription>
              Create a new course under one of your departments.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="dept">Department</Label>
              <Select
                value={form.departmentId}
                onValueChange={(v) => setForm((p) => ({ ...p, departmentId: v }))}
              >
                <SelectTrigger id="dept" className="w-full">
                  <SelectValue placeholder="Select a department" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="course-name">Course name</Label>
              <Input
                id="course-name"
                placeholder="e.g. B.Tech in Computer Science"
                value={form.courseName}
                onChange={(e) => setForm((p) => ({ ...p, courseName: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="course-code">Course code</Label>
                <Input
                  id="course-code"
                  placeholder="BTCS"
                  value={form.courseCode}
                  onChange={(e) => setForm((p) => ({ ...p, courseCode: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="duration">Duration (years)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="1"
                  max="8"
                  value={form.durationYears}
                  onChange={(e) => setForm((p) => ({ ...p, durationYears: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={creating}>
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Create Course
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
