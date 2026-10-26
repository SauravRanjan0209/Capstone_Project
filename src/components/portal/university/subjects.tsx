'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableHeader, TableBody, TableHead, TableRow,
} from '@/components/ui/table'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import {
  Plus, Loader2, BookOpen,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { LoadingState, ErrorState, EmptyState } from '@/components/portal/shared/util'
import { SubjectRowItem, type SubjectRow, type EditState } from './subject-row'

interface CourseOption {
  id: string
  courseName: string
  courseCode: string | null
  department: { id: string; name: string }
}

export function SubjectsView() {
  const { toast } = useToast()
  const [subjects, setSubjects] = useState<SubjectRow[]>([])
  const [courses, setCourses] = useState<CourseOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [courseFilter, setCourseFilter] = useState<string>('all')

  const [addOpen, setAddOpen] = useState(false)
  const [createForm, setCreateForm] = useState({
    courseId: '',
    subjectName: '',
    subjectCode: '',
    semester: '',
    syllabusText: '',
    learningOutcomes: '',
  })
  const [creating, setCreating] = useState(false)

  // Edit form state (keyed by subject id)
  const [editState, setEditState] = useState<Record<string, EditState>>({})

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [sRes, cRes] = await Promise.all([
        fetch('/api/university/subjects', { cache: 'no-store' }),
        fetch('/api/university/courses', { cache: 'no-store' }),
      ])
      if (!sRes.ok) throw new Error(`Subjects failed (${sRes.status})`)
      const sJson = await sRes.json()
      const cJson = cRes.ok ? await cRes.json() : { courses: [] }
      setSubjects(sJson.subjects || [])
      setCourses(cJson.courses || [])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load subjects'
      setError(msg)
      toast({ title: 'Could not load subjects', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filteredSubjects = useMemo(() => {
    if (courseFilter === 'all') return subjects
    return subjects.filter((s) => s.course.id === courseFilter)
  }, [subjects, courseFilter])

  const initEdit = (s: SubjectRow) => {
    setEditState((prev) => ({
      ...prev,
      [s.id]: {
        syllabus: s.syllabusText ?? '',
        outcomes: s.learningOutcomes ?? '',
        saving: false,
      },
    }))
  }

  const setEditField = (id: string, key: 'syllabus' | 'outcomes', v: string) => {
    setEditState((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || { syllabus: '', outcomes: '', saving: false }), [key]: v },
    }))
  }

  const handleSave = async (subject: SubjectRow) => {
    const st = editState[subject.id]
    if (!st) return
    setEditState((prev) => prev[subject.id]
      ? { ...prev, [subject.id]: { ...prev[subject.id], saving: true } }
      : prev)
    try {
      const res = await fetch('/api/university/subjects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          id: subject.id,
          syllabusText: st.syllabus,
          learningOutcomes: st.outcomes,
        }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      const data = await res.json()
      setSubjects((prev) => prev.map((s) =>
        s.id === subject.id
          ? { ...s, syllabusText: data.subject.syllabusText, learningOutcomes: data.subject.learningOutcomes }
          : s,
      ))
      toast({ title: 'Subject updated', description: subject.subjectName })
    } catch (e) {
      toast({
        title: 'Update failed',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setEditState((prev) => prev[subject.id]
        ? { ...prev, [subject.id]: { ...prev[subject.id], saving: false } }
        : prev)
    }
  }

  const handleCreate = async () => {
    if (!createForm.courseId) {
      toast({ title: 'Select a course', variant: 'destructive' })
      return
    }
    if (!createForm.subjectName.trim()) {
      toast({ title: 'Subject name required', variant: 'destructive' })
      return
    }
    setCreating(true)
    try {
      const res = await fetch('/api/university/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          courseId: createForm.courseId,
          subjectName: createForm.subjectName.trim(),
          subjectCode: createForm.subjectCode.trim() || undefined,
          semester: createForm.semester ? Number(createForm.semester) : undefined,
          syllabusText: createForm.syllabusText.trim() || undefined,
          learningOutcomes: createForm.learningOutcomes.trim() || undefined,
        }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      toast({ title: 'Subject created', description: createForm.subjectName.trim() })
      setCreateForm({
        courseId: '', subjectName: '', subjectCode: '',
        semester: '', syllabusText: '', learningOutcomes: '',
      })
      setAddOpen(false)
      await load()
    } catch (e) {
      toast({
        title: 'Could not create subject',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setCreating(false)
    }
  }

  if (loading) return <LoadingState label="Loading subjects..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Subjects</h1>
          <p className="text-sm text-muted-foreground">
            Edit syllabus &amp; learning outcomes, then run AI mapping to align with industry skills.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add Subject
        </Button>
      </div>

      {/* Filter */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 flex-1">
            <BookOpen className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground whitespace-nowrap">Filter by course:</span>
            <Select value={courseFilter} onValueChange={setCourseFilter}>
              <SelectTrigger className="w-full sm:w-72">
                <SelectValue placeholder="All courses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All courses</SelectItem>
                {courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.courseName}
                    {c.courseCode && ` (${c.courseCode})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Badge variant="outline" className="self-start sm:self-auto">
            {filteredSubjects.length} subject{filteredSubjects.length === 1 ? '' : 's'}
          </Badge>
        </CardContent>
      </Card>

      {/* Subject list */}
      {filteredSubjects.length === 0 ? (
        <EmptyState
          title="No subjects found"
          description="Add a subject to start managing its syllabus and skill mappings."
          icon={BookOpen}
          action={
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> Add Subject
            </Button>
          }
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Subjects</CardTitle>
            <CardDescription>Expand a subject to edit its syllabus and view mapped skills.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-h-[28rem] overflow-y-auto -mx-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead className="hidden md:table-cell">Course</TableHead>
                    <TableHead className="hidden sm:table-cell">Sem</TableHead>
                    <TableHead>Skills</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubjects.map((s) => (
                    <SubjectRowItem
                      key={s.id}
                      subject={s}
                      editState={editState[s.id]}
                      onInitEdit={() => initEdit(s)}
                      onSetField={(k, v) => setEditField(s.id, k, v)}
                      onSave={() => handleSave(s)}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add subject dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Subject</DialogTitle>
            <DialogDescription>
              Create a subject under a course. You can edit the syllabus and run AI mapping afterward.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="sub-course">Course</Label>
                <Select
                  value={createForm.courseId}
                  onValueChange={(v) => setCreateForm((p) => ({ ...p, courseId: v }))}
                >
                  <SelectTrigger id="sub-course" className="w-full">
                    <SelectValue placeholder="Select a course" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.courseName}
                        {c.courseCode && ` (${c.courseCode})`}
                        {' — '}
                        {c.department.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sub-name">Subject name</Label>
                <Input
                  id="sub-name"
                  placeholder="e.g. Data Structures & Algorithms"
                  value={createForm.subjectName}
                  onChange={(e) => setCreateForm((p) => ({ ...p, subjectName: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="sub-code">Code</Label>
                  <Input
                    id="sub-code"
                    placeholder="CS201"
                    value={createForm.subjectCode}
                    onChange={(e) => setCreateForm((p) => ({ ...p, subjectCode: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sub-sem">Semester</Label>
                  <Input
                    id="sub-sem"
                    type="number"
                    min="1"
                    max="12"
                    placeholder="3"
                    value={createForm.semester}
                    onChange={(e) => setCreateForm((p) => ({ ...p, semester: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sub-syllabus">Syllabus text</Label>
              <Textarea
                id="sub-syllabus"
                rows={4}
                placeholder="Paste the subject syllabus here — topics, modules, readings..."
                value={createForm.syllabusText}
                onChange={(e) => setCreateForm((p) => ({ ...p, syllabusText: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sub-outcomes">Learning outcomes</Label>
              <Textarea
                id="sub-outcomes"
                rows={3}
                placeholder="What students should be able to do after this subject..."
                value={createForm.learningOutcomes}
                onChange={(e) => setCreateForm((p) => ({ ...p, learningOutcomes: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={creating}>
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Create Subject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
