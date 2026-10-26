'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import {
  Plus, Loader2, Building2, BookOpen, Users, ArrowRight, Hash,
} from 'lucide-react'
import { useMe } from '@/lib/session'
import { useToast } from '@/hooks/use-toast'
import { LoadingState, ErrorState } from '@/components/portal/shared/util'

interface DepartmentCourse { id: string; courseName: string }
interface DepartmentRow {
  id: string
  name: string
  courses: DepartmentCourse[]
  _count: { students: number }
}

interface OnNavigate { (v: string): void }

export function DepartmentsView({ onNavigate }: { onNavigate?: OnNavigate }) {
  const { user } = useMe()
  const { toast } = useToast()
  const [departments, setDepartments] = useState<DepartmentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/university/departments', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const data = await res.json()
      setDepartments(data.departments || [])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load departments'
      setError(msg)
      toast({ title: 'Could not load departments', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleCreate = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast({ title: 'Department name required', variant: 'destructive' })
      return
    }
    setCreating(true)
    try {
      const res = await fetch('/api/university/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ name: trimmed }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      toast({ title: 'Department created', description: trimmed })
      setName('')
      setAddOpen(false)
      await load()
    } catch (e) {
      toast({
        title: 'Could not create department',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setCreating(false)
    }
  }

  const uniName = user?.university?.name ?? 'Your University'

  if (loading) return <LoadingState label="Loading departments..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  const totalCourses = departments.reduce((s, d) => s + d.courses.length, 0)
  const totalStudents = departments.reduce((s, d) => s + d._count.students, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Departments</h1>
          <p className="text-sm text-muted-foreground">
            Manage academic departments at <span className="font-medium text-foreground">{uniName}</span>.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add Department
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Departments</p>
                <p className="text-2xl font-bold mt-1">{departments.length}</p>
              </div>
              <div className="rounded-lg p-2 bg-violet-50 text-violet-600">
                <Building2 className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Courses</p>
                <p className="text-2xl font-bold mt-1">{totalCourses}</p>
              </div>
              <div className="rounded-lg p-2 bg-amber-50 text-amber-600">
                <BookOpen className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Students</p>
                <p className="text-2xl font-bold mt-1">{totalStudents}</p>
              </div>
              <div className="rounded-lg p-2 bg-emerald-50 text-emerald-600">
                <Users className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Department list */}
      {departments.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center space-y-3">
            <div className="mx-auto w-fit rounded-full bg-muted p-3 text-muted-foreground">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">No departments yet</p>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto mt-1">
                Create your first department to start organizing courses and students.
              </p>
            </div>
            <Button onClick={() => setAddOpen(true)} className="mt-2">
              <Plus className="h-4 w-4" /> Add Department
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Departments</CardTitle>
            <CardDescription>
              Click &quot;View courses&quot; to manage courses within a department.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-h-96 overflow-y-auto -mx-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden sm:table-cell">Courses</TableHead>
                    <TableHead>Students</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {departments.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className="rounded-md bg-violet-50 text-violet-600 p-1.5">
                            <Hash className="h-3.5 w-3.5" />
                          </div>
                          {d.name}
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <Badge variant="outline">{d.courses.length}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-emerald-100 text-emerald-700">{d._count.students}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onNavigate?.('uni-courses')}
                        >
                          View courses <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add department dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Department</DialogTitle>
            <DialogDescription>
              Create a new academic department. Courses and students can be associated with it later.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="dept-name">Department name</Label>
              <Input
                id="dept-name"
                placeholder="e.g. Computer Science & Engineering"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !creating) handleCreate()
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={creating}>
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
