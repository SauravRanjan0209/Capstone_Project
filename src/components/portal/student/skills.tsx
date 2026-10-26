'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import { useMe, type StudentSkill } from '@/lib/session'
import { useToast } from '@/hooks/use-toast'
import {
  Plus, Trash2, Loader2, Search, Layers, Sparkles, Pencil,
} from 'lucide-react'

type Proficiency = 'beginner' | 'intermediate' | 'advanced' | 'expert'

const PROF_BADGE: Record<Proficiency, string> = {
  beginner: 'bg-slate-100 text-slate-700',
  intermediate: 'bg-sky-100 text-sky-700',
  advanced: 'bg-violet-100 text-violet-700',
  expert: 'bg-emerald-100 text-emerald-700',
}

interface SkillCatalogItem {
  id: string
  skillName: string
  category: string | null
}

export function SkillsView() {
  const { user, loading, refresh } = useMe()
  const { toast } = useToast()
  const student = user?.student

  const [catalog, setCatalog] = useState<SkillCatalogItem[]>([])
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [newSkillName, setNewSkillName] = useState('')
  const [newProficiency, setNewProficiency] = useState<Proficiency>('beginner')
  const [newConfidence, setNewConfidence] = useState('')
  const [adding, setAdding] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<StudentSkill | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Load catalog (for autocomplete suggestions)
  useEffect(() => {
    let cancelled = false
    fetch('/api/skills', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { if (!cancelled) setCatalog(d.skills || []) })
      .catch(() => { /* silent */ })
    return () => { cancelled = true }
  }, [])

  const skills = useMemo(() => student?.skills ?? [], [student])

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return catalog.slice(0, 8)
    return catalog
      .filter((s) => s.skillName.toLowerCase().includes(q))
      .slice(0, 12)
  }, [catalog, search])

  const handleAdd = async () => {
    const name = newSkillName.trim()
    if (!name) {
      toast({ title: 'Skill name required', variant: 'destructive' })
      return
    }
    if (!student) return
    setAdding(true)
    try {
      const body: Record<string, unknown> = {
        skillName: name,
        proficiency: newProficiency,
        source: 'manual',
      }
      if (newConfidence) body.confidenceScore = Number(newConfidence)
      const res = await fetch(`/api/students/${student.id}/skills`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      await refresh()
      toast({ title: 'Skill added', description: `${name} (${newProficiency})` })
      setNewSkillName('')
      setNewConfidence('')
      setNewProficiency('beginner')
      setAddOpen(false)
    } catch (e) {
      toast({
        title: 'Could not add skill',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setAdding(false)
    }
  }

  const handleProficiencyChange = async (sk: StudentSkill, next: Proficiency) => {
    if (!student) return
    try {
      const res = await fetch(`/api/students/${student.id}/skills`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          skillName: sk.skill.skillName,
          proficiency: next,
          source: sk.source,
          verified: sk.verified,
        }),
      })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      await refresh()
      toast({ title: 'Updated', description: `${sk.skill.skillName} → ${next}` })
    } catch (e) {
      toast({
        title: 'Update failed',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget || !student) return
    setDeleting(true)
    try {
      const res = await fetch(
        `/api/students/${student.id}/skills?skillId=${deleteTarget.skill.id}`,
        { method: 'DELETE', cache: 'no-store' },
      )
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      await refresh()
      toast({ title: 'Skill removed', description: deleteTarget.skill.skillName })
      setDeleteTarget(null)
    } catch (e) {
      toast({
        title: 'Could not remove skill',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  if (loading || !user) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <div className="grid md:grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Skills</h1>
          <p className="text-sm text-muted-foreground">
            Manage the skills recruiters and AI tools see on your profile.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add skill
        </Button>
      </div>

      {skills.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center space-y-2">
            <div className="mx-auto w-fit rounded-full bg-muted p-3 text-muted-foreground">
              <Layers className="h-6 w-6" />
            </div>
            <p className="font-medium">No skills yet</p>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              Add skills manually or run a resume analysis to auto-extract them.
            </p>
            <Button onClick={() => setAddOpen(true)} className="mt-2">
              <Plus className="h-4 w-4" /> Add your first skill
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {skills.map((sk) => {
            const prof = (sk.proficiency as Proficiency) || 'beginner'
            const conf = sk.confidenceScore ?? null
            return (
              <Card key={sk.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold truncate">{sk.skill.skillName}</p>
                        {sk.source === 'resume' && (
                          <Badge variant="outline" className="text-[10px] gap-1 text-emerald-700 border-emerald-200">
                            <Sparkles className="h-2.5 w-2.5" /> resume
                          </Badge>
                        )}
                        {sk.verified && (
                          <Badge variant="outline" className="text-[10px] text-violet-700 border-violet-200">
                            verified
                          </Badge>
                        )}
                      </div>
                      {sk.skill.category && (
                        <p className="text-xs text-muted-foreground mt-0.5">{sk.skill.category}</p>
                      )}
                    </div>
                    <Button
                      size="icon" variant="ghost"
                      onClick={() => setDeleteTarget(sk)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge className={PROF_BADGE[prof]}>{prof}</Badge>
                    <Select value={prof} onValueChange={(v) => handleProficiencyChange(sk, v as Proficiency)}>
                      <SelectTrigger size="sm" className="ml-auto w-28 h-7 text-xs">
                        <Pencil className="h-3 w-3" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="beginner">Beginner</SelectItem>
                        <SelectItem value="intermediate">Intermediate</SelectItem>
                        <SelectItem value="advanced">Advanced</SelectItem>
                        <SelectItem value="expert">Expert</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span>Confidence</span>
                      <span>{conf != null ? `${Math.round(conf)}%` : '—'}</span>
                    </div>
                    <Progress value={conf ?? 0} className="h-1.5" />
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Add skill dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a skill</DialogTitle>
            <DialogDescription>
              Search the catalog or type a new skill name. You can set proficiency and confidence.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="skill-search">Search</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="skill-search"
                  placeholder="Type a skill name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              {filteredCatalog.length > 0 && (
                <div className="max-h-40 overflow-y-auto rounded-md border bg-background mt-1">
                  {filteredCatalog.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => { setNewSkillName(s.skillName); setSearch('') }}
                      className="w-full text-left px-3 py-1.5 text-sm hover:bg-muted flex items-center justify-between"
                    >
                      <span>{s.skillName}</span>
                      {s.category && (
                        <span className="text-[10px] text-muted-foreground">{s.category}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="skill-name">Skill name</Label>
              <Input
                id="skill-name"
                placeholder="e.g. Python"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Proficiency</Label>
                <Select value={newProficiency} onValueChange={(v) => setNewProficiency(v as Proficiency)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                    <SelectItem value="expert">Expert</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confidence">Confidence %</Label>
                <Input
                  id="confidence"
                  type="number"
                  min="0"
                  max="100"
                  placeholder="80"
                  value={newConfidence}
                  onChange={(e) => setNewConfidence(e.target.value)}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={adding}>
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Add skill
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove skill?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove <strong>{deleteTarget?.skill.skillName}</strong> from your profile.
              You can re-add it later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
