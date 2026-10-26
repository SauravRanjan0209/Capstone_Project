'use client'

import { useEffect, useState } from 'react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { Plus, Loader2 } from 'lucide-react'
import { SkillsEditor, type DraftSkill } from './skills-editor'

interface CreateOpportunityDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
}

const EMPTY_FORM = {
  title: '',
  opportunityType: 'internship' as 'internship' | 'job',
  description: '',
  location: '',
  workMode: 'onsite' as 'onsite' | 'remote' | 'hybrid',
  minimumCgpa: '',
  vacancies: '1',
  stipend: '',
  salaryMin: '',
  salaryMax: '',
  applicationDeadline: '',
  status: 'published' as 'draft' | 'published' | 'closed',
}

export function CreateOpportunityDialog({ open, onOpenChange, onCreated }: CreateOpportunityDialogProps) {
  const { toast } = useToast()
  const [form, setForm] = useState(EMPTY_FORM)
  const [skills, setSkills] = useState<DraftSkill[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) {
      setForm(EMPTY_FORM)
      setSkills([])
    }
  }, [open])

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      toast({ title: 'Title is required', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const body: Record<string, unknown> = {
        title: form.title.trim(),
        opportunityType: form.opportunityType,
        description: form.description.trim() || undefined,
        location: form.location.trim() || undefined,
        workMode: form.workMode,
        minimumCgpa: form.minimumCgpa ? Number(form.minimumCgpa) : undefined,
        vacancies: form.vacancies ? Number(form.vacancies) : 1,
        stipend: form.stipend ? Number(form.stipend) : undefined,
        salaryMin: form.salaryMin ? Number(form.salaryMin) : undefined,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : undefined,
        applicationDeadline: form.applicationDeadline || undefined,
        status: form.status,
        skills: skills.map((s) => ({ name: s.name, importance: s.importance, weight: s.weight })),
      }
      const res = await fetch('/api/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      toast({ title: 'Opportunity posted', description: form.title.trim() })
      onOpenChange(false)
      onCreated()
    } catch (e) {
      toast({
        title: 'Could not create opportunity',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Post a New Opportunity</DialogTitle>
          <DialogDescription>
            Fill in the role details. You can save as draft and publish later.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              placeholder="e.g. Frontend Developer Intern"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Opportunity type</Label>
              <Select value={form.opportunityType} onValueChange={(v) => update('opportunityType', v as 'internship' | 'job')}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="internship">Internship</SelectItem>
                  <SelectItem value="job">Job</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Work mode</Label>
              <Select value={form.workMode} onValueChange={(v) => update('workMode', v as 'onsite' | 'remote' | 'hybrid')}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="onsite">Onsite</SelectItem>
                  <SelectItem value="remote">Remote</SelectItem>
                  <SelectItem value="hybrid">Hybrid</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={4}
              placeholder="Describe the role, responsibilities, and what a candidate will work on..."
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                placeholder="e.g. Bengaluru, IN"
                value={form.location}
                onChange={(e) => update('location', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deadline">Application deadline</Label>
              <Input
                id="deadline"
                type="date"
                value={form.applicationDeadline}
                onChange={(e) => update('applicationDeadline', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="vacancies">Vacancies</Label>
              <Input id="vacancies" type="number" min="1" value={form.vacancies}
                onChange={(e) => update('vacancies', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="minCgpa">Min CGPA</Label>
              <Input id="minCgpa" type="number" step="0.1" min="0" max="10" placeholder="7.0"
                value={form.minimumCgpa} onChange={(e) => update('minimumCgpa', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stipend">Stipend (₹/mo)</Label>
              <Input id="stipend" type="number" placeholder="15000"
                value={form.stipend} onChange={(e) => update('stipend', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="salaryMin">Salary min (₹)</Label>
              <Input id="salaryMin" type="number" placeholder="500000"
                value={form.salaryMin} onChange={(e) => update('salaryMin', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="salaryMax">Salary max (₹)</Label>
              <Input id="salaryMax" type="number" placeholder="800000"
                value={form.salaryMax} onChange={(e) => update('salaryMax', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => update('status', v as 'draft' | 'published' | 'closed')}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <SkillsEditor skills={skills} onChange={setSkills} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {form.status === 'draft' ? 'Save draft' : 'Post opportunity'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
