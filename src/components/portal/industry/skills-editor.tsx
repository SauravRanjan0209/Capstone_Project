'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { Plus, X, Search } from 'lucide-react'

export interface DraftSkill {
  name: string
  importance: 'required' | 'preferred'
  weight: number
}

interface SkillCatalogItem {
  id: string
  skillName: string
  category: string | null
}

interface SkillsEditorProps {
  skills: DraftSkill[]
  onChange: (next: DraftSkill[]) => void
}

export function SkillsEditor({ skills, onChange }: SkillsEditorProps) {
  const { toast } = useToast()
  const [catalog, setCatalog] = useState<SkillCatalogItem[]>([])
  const [skillSearch, setSkillSearch] = useState('')
  const [newSkillName, setNewSkillName] = useState('')
  const [newSkillImportance, setNewSkillImportance] = useState<'required' | 'preferred'>('required')
  const [newSkillWeight, setNewSkillWeight] = useState('1.0')

  useEffect(() => {
    let cancelled = false
    fetch('/api/skills', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { if (!cancelled) setCatalog(d.skills || []) })
      .catch(() => { /* silent */ })
    return () => { cancelled = true }
  }, [])

  const filteredCatalog = useMemo(() => {
    const q = skillSearch.trim().toLowerCase()
    if (!q) return catalog.slice(0, 6)
    return catalog.filter((s) => s.skillName.toLowerCase().includes(q)).slice(0, 10)
  }, [catalog, skillSearch])

  const addSkill = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      toast({ title: 'Skill already added', variant: 'destructive' })
      return
    }
    onChange([...skills, {
      name: trimmed,
      importance: newSkillImportance,
      weight: Number(newSkillWeight) || 1.0,
    }])
    setNewSkillName('')
    setSkillSearch('')
  }

  const removeSkill = (idx: number) => {
    onChange(skills.filter((_, i) => i !== idx))
  }

  return (
    <div className="space-y-2">
      <Label>Required / Preferred skills</Label>
      <div className="rounded-md border p-3 space-y-3 bg-muted/30">
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {skills.map((s, i) => (
              <Badge
                key={`${s.name}-${i}`}
                variant="outline"
                className={
                  s.importance === 'required'
                    ? 'bg-rose-50 text-rose-700 border-rose-200 gap-1'
                    : 'bg-amber-50 text-amber-700 border-amber-200 gap-1'
                }
              >
                {s.name}
                <span className="text-[9px] uppercase opacity-70">{s.importance}</span>
                <button
                  type="button"
                  onClick={() => removeSkill(i)}
                  className="ml-1 hover:text-destructive"
                  aria-label={`Remove ${s.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search skill catalog..."
            value={skillSearch}
            onChange={(e) => setSkillSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        {filteredCatalog.length > 0 && (
          <div className="max-h-32 overflow-y-auto rounded-md border bg-background">
            {filteredCatalog.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => addSkill(s.skillName)}
                className="w-full text-left px-3 py-1.5 text-sm hover:bg-muted flex items-center justify-between"
              >
                <span>{s.skillName}</span>
                {s.category && <span className="text-[10px] text-muted-foreground">{s.category}</span>}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_100px_auto] gap-2">
          <Input
            placeholder="Type a new skill..."
            value={newSkillName}
            onChange={(e) => setNewSkillName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addSkill(newSkillName)
              }
            }}
          />
          <Select value={newSkillImportance} onValueChange={(v) => setNewSkillImportance(v as 'required' | 'preferred')}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="required">Required</SelectItem>
              <SelectItem value="preferred">Preferred</SelectItem>
            </SelectContent>
          </Select>
          <Input
            type="number"
            step="0.1"
            min="0"
            max="5"
            value={newSkillWeight}
            onChange={(e) => setNewSkillWeight(e.target.value)}
            aria-label="Weight"
          />
          <Button type="button" variant="outline" onClick={() => addSkill(newSkillName)}>
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground">
          Required skills filter out unqualified candidates; preferred skills boost their match score.
        </p>
      </div>
    </div>
  )
}
