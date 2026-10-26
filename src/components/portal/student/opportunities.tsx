'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import {
  Search, Briefcase, Building2, MapPin, Clock, Users, CheckCircle2,
  Loader2, DollarSign, CalendarDays, ChevronRight, BriefcaseBusiness,
} from 'lucide-react'

interface OpportunitySkill { skill: { id: string; skillName: string } }
interface Opportunity {
  id: string
  title: string
  opportunityType: string
  description?: string | null
  location: string | null
  workMode: string | null
  minimumCgpa: number | null
  vacancies: number | null
  stipend: number | null
  salaryMin: number | null
  salaryMax: number | null
  applicationDeadline: string | null
  status: string
  createdAt: string
  company: { id: string; name: string; industry?: string | null } | null
  opportunitySkills: OpportunitySkill[]
  _count?: { applications: number }
  hasApplied?: boolean
}

export function OpportunitiesView() {
  const { toast } = useToast()
  const [list, setList] = useState<Opportunity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [type, setType] = useState<'all' | 'internship' | 'job'>('all')
  const [applyingId, setApplyingId] = useState<string | null>(null)
  const [detail, setDetail] = useState<Opportunity | null>(null)
  const [coverNote, setCoverNote] = useState('')
  const [showCover, setShowCover] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (type !== 'all') params.set('type', type)
      if (q.trim()) params.set('q', q.trim())
      const res = await fetch(`/api/opportunities?${params.toString()}`, { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const data = await res.json()
      setList(data.opportunities || [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load opportunities')
    } finally {
      setLoading(false)
    }
  }, [q, type])

  useEffect(() => {
    const t = setTimeout(load, 250)
    return () => clearTimeout(t)
  }, [load])

  const handleApply = async (opp: Opportunity, withCover = false) => {
    setApplyingId(opp.id)
    try {
      const body: Record<string, unknown> = { opportunityId: opp.id }
      if (withCover && coverNote.trim()) body.coverNote = coverNote.trim()
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      setList((prev) => prev.map((o) => (o.id === opp.id ? { ...o, hasApplied: true } : o)))
      toast({ title: 'Application submitted', description: `Applied to ${opp.title}` })
      setShowCover(false)
      setCoverNote('')
      setDetail(null)
    } catch (e) {
      toast({
        title: 'Could not apply',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setApplyingId(null)
    }
  }

  const money = (o: Opportunity) => {
    if (o.stipend) return `₹${o.stipend.toLocaleString()}/mo stipend`
    if (o.salaryMin || o.salaryMax) {
      const lo = o.salaryMin ? `${(o.salaryMin / 100000).toFixed(1)}L` : ''
      const hi = o.salaryMax ? `${(o.salaryMax / 100000).toFixed(1)}L` : ''
      return `₹${lo}${hi ? `–${hi}` : ''} CTC`
    }
    return null
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Browse Opportunities</h1>
        <p className="text-sm text-muted-foreground">
          Find internships and jobs posted by partner companies.
        </p>
      </div>

      {/* Filter bar */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by role title..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={type} onValueChange={(v) => setType(v as 'all' | 'internship' | 'job')}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="internship">Internship</SelectItem>
              <SelectItem value="job">Job</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* List */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44" />)}
        </div>
      ) : error ? (
        <Card className="border-destructive/30">
          <CardContent className="py-6 text-center text-sm text-destructive">{error}</CardContent>
        </Card>
      ) : list.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center space-y-2">
            <div className="mx-auto w-fit rounded-full bg-muted p-3 text-muted-foreground">
              <BriefcaseBusiness className="h-6 w-6" />
            </div>
            <p className="font-medium">No opportunities match your filters</p>
            <p className="text-sm text-muted-foreground">Try clearing the search or switching type.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {list.map((o) => (
            <Card key={o.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      onClick={() => setDetail(o)}
                      className="text-left font-semibold leading-tight hover:underline"
                    >
                      {o.title}
                    </button>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Building2 className="h-3 w-3" />
                      {o.company?.name ?? 'Unknown'}
                      {o.company?.industry && (
                        <span className="opacity-60">· {o.company.industry}</span>
                      )}
                    </p>
                  </div>
                  <Badge
                    className={
                      o.opportunityType === 'internship'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }
                  >
                    {o.opportunityType}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {o.location && (
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{o.location}</span>
                  )}
                  {o.workMode && (
                    <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{o.workMode}</span>
                  )}
                  {o._count?.applications != null && (
                    <span className="flex items-center gap-1"><Users className="h-3 w-3" />{o._count.applications} applied</span>
                  )}
                </div>

                {o.opportunitySkills && o.opportunitySkills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {o.opportunitySkills.slice(0, 5).map((s, i) => (
                      <Badge key={i} variant="outline" className="text-[10px]">
                        {s.skill.skillName}
                      </Badge>
                    ))}
                    {o.opportunitySkills.length > 5 && (
                      <Badge variant="outline" className="text-[10px]">
                        +{o.opportunitySkills.length - 5} more
                      </Badge>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <div className="text-xs text-muted-foreground space-y-0.5">
                    {money(o) && (
                      <p className="flex items-center gap-1"><DollarSign className="h-3 w-3" />{money(o)}</p>
                    )}
                    {o.applicationDeadline && (
                      <p className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />Due {new Date(o.applicationDeadline).toLocaleDateString()}</p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    disabled={o.hasApplied || applyingId === o.id}
                    onClick={() => o.hasApplied ? undefined : handleApply(o)}
                    variant={o.hasApplied ? 'secondary' : 'default'}
                  >
                    {applyingId === o.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : o.hasApplied ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : null}
                    {o.hasApplied ? 'Applied' : 'Apply'}
                  </Button>
                </div>

                <button
                  onClick={() => setDetail(o)}
                  className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                >
                  View details <ChevronRight className="h-3 w-3" />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Detail dialog */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detail?.title}</DialogTitle>
            <DialogDescription className="flex items-center gap-2">
              <Building2 className="h-3 w-3" />
              {detail?.company?.name}
              {detail?.company?.industry && (
                <span className="opacity-60">· {detail.company.industry}</span>
              )}
            </DialogDescription>
          </DialogHeader>
          {detail && (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              <div className="flex flex-wrap gap-2">
                <Badge className={detail.opportunityType === 'internship' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>
                  {detail.opportunityType}
                </Badge>
                {detail.workMode && <Badge variant="outline">{detail.workMode}</Badge>}
                {detail.location && <Badge variant="outline">{detail.location}</Badge>}
                {detail.vacancies && <Badge variant="outline">{detail.vacancies} openings</Badge>}
                {detail.minimumCgpa && <Badge variant="outline">Min CGPA {detail.minimumCgpa}</Badge>}
              </div>

              {detail.description && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                    Description
                  </p>
                  <p className="text-sm whitespace-pre-wrap">{detail.description}</p>
                </div>
              )}

              {detail.opportunitySkills && detail.opportunitySkills.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                    Required Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.opportunitySkills.map((s, i) => (
                      <Badge key={i} variant="secondary">{s.skill.skillName}</Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                {money(detail) && (
                  <div className="rounded-md bg-muted/50 p-2.5 text-sm">
                    <p className="text-[10px] uppercase text-muted-foreground">Compensation</p>
                    <p className="font-medium">{money(detail)}</p>
                  </div>
                )}
                {detail.applicationDeadline && (
                  <div className="rounded-md bg-muted/50 p-2.5 text-sm">
                    <p className="text-[10px] uppercase text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Deadline
                    </p>
                    <p className="font-medium">{new Date(detail.applicationDeadline).toLocaleDateString()}</p>
                  </div>
                )}
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-2 sm:justify-end">
                <Button
                  variant="outline"
                  onClick={() => setShowCover((v) => !v)}
                  disabled={detail.hasApplied}
                >
                  Add cover note
                </Button>
                <Button
                  disabled={detail.hasApplied || applyingId === detail.id}
                  onClick={() => handleApply(detail)}
                >
                  {applyingId === detail.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {detail.hasApplied ? 'Already applied' : 'Apply now'}
                </Button>
              </div>

              {showCover && (
                <div className="space-y-1.5 pt-1">
                  <Label htmlFor="cover">Cover note (optional)</Label>
                  <Textarea
                    id="cover"
                    rows={3}
                    placeholder="Briefly introduce yourself..."
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                  />
                  <Button size="sm" onClick={() => handleApply(detail, true)} disabled={applyingId === detail.id}>
                    Submit with cover note
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
