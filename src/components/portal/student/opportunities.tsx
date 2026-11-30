'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { useMe } from '@/lib/session'
import { cn } from '@/lib/utils'
import {
  Search, Briefcase, Building2, MapPin, Clock, Users, CheckCircle2,
  Loader2, DollarSign, CalendarDays, ChevronRight, BriefcaseBusiness,
  Bookmark, BookmarkCheck, ExternalLink, X, Sparkles, GraduationCap,
} from 'lucide-react'

interface OpportunitySkill {
  skill: { id: string; skillName: string }
  importance?: string
  weight?: number
}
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
  externalApplyUrl?: string | null
  experienceLevel?: string | null
  isSample?: boolean
  status: string
  createdAt: string
  company: { id: string; name: string; industry?: string | null } | null
  opportunitySkills: OpportunitySkill[]
  _count?: { applications: number }
  hasApplied?: boolean
  isSaved?: boolean
  matchPercentage?: number | null
  matchedSkills?: string[]
  missingSkills?: string[]
}

interface SavedResponse {
  opportunities: Opportunity[]
  savedAt?: Record<string, string>
}

const TYPE_BADGE: Record<string, string> = {
  internship: 'bg-emerald-100 text-emerald-700',
  job: 'bg-amber-100 text-amber-700',
  training: 'bg-violet-100 text-violet-700',
}

const EXP_BADGE: Record<string, string> = {
  entry: 'bg-slate-100 text-slate-700',
  junior: 'bg-emerald-100 text-emerald-700',
  mid: 'bg-violet-100 text-violet-700',
  senior: 'bg-amber-100 text-amber-700',
}

function matchColor(pct: number | null | undefined): string {
  if (pct == null) return 'bg-slate-200'
  if (pct >= 70) return 'bg-emerald-500'
  if (pct >= 40) return 'bg-amber-500'
  return 'bg-rose-500'
}

function matchTextColor(pct: number | null | undefined): string {
  if (pct == null) return 'text-slate-500'
  if (pct >= 70) return 'text-emerald-700'
  if (pct >= 40) return 'text-amber-700'
  return 'text-rose-700'
}

function money(o: Opportunity): string | null {
  if (o.stipend) return `₹${o.stipend.toLocaleString()}/mo stipend`
  if (o.salaryMin || o.salaryMax) {
    const lo = o.salaryMin ? `${(o.salaryMin / 100000).toFixed(1)}L` : ''
    const hi = o.salaryMax ? `${(o.salaryMax / 100000).toFixed(1)}L` : ''
    return `₹${lo}${hi ? `–${hi}` : ''} CTC`
  }
  return null
}

export function OpportunitiesView() {
  const { toast } = useToast()
  const { user } = useMe()
  const isStudent = user?.role === 'student'

  const [list, setList] = useState<Opportunity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [q, setQ] = useState('')
  const [type, setType] = useState<'all' | 'internship' | 'job' | 'training'>('all')
  const [experience, setExperience] = useState<'all' | 'entry' | 'junior' | 'mid' | 'senior'>('all')
  const [location, setLocation] = useState('')
  const [skillsInput, setSkillsInput] = useState('')
  const [sort, setSort] = useState<'recent' | 'match'>('recent')
  const [showSavedOnly, setShowSavedOnly] = useState(false)

  // Apply dialog
  const [applyingId, setApplyingId] = useState<string | null>(null)
  const [detail, setDetail] = useState<Opportunity | null>(null)
  const [coverNote, setCoverNote] = useState('')
  const [showCover, setShowCover] = useState(false)

  // Bookmark mutation tracking
  const [bookmarkingId, setBookmarkingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      if (showSavedOnly) {
        const res = await fetch('/api/opportunities/saved', { cache: 'no-store' })
        if (!res.ok) throw new Error(`Failed (${res.status})`)
        const data: SavedResponse = await res.json()
        setList(data.opportunities || [])
        return
      }
      const params = new URLSearchParams()
      if (type !== 'all') params.set('type', type)
      if (q.trim()) params.set('q', q.trim())
      if (location.trim()) params.set('location', location.trim())
      if (experience !== 'all') params.set('experience', experience)
      if (skillsInput.trim()) {
        const parts = skillsInput.split(',').map((s) => s.trim()).filter(Boolean)
        if (parts.length > 0) params.set('skills', parts.join(','))
      }
      if (sort === 'match' && isStudent) params.set('sort', 'match')
      const res = await fetch(`/api/opportunities?${params.toString()}`, { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const data = await res.json()
      setList(data.opportunities || [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load opportunities')
    } finally {
      setLoading(false)
    }
  }, [q, type, location, experience, skillsInput, sort, showSavedOnly, isStudent])

  useEffect(() => {
    const t = setTimeout(() => void load(), 250)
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

  const handleBookmark = async (opp: Opportunity) => {
    setBookmarkingId(opp.id)
    const willSave = !opp.isSaved
    // Optimistic update
    setList((prev) => prev.map((o) => (o.id === opp.id ? { ...o, isSaved: willSave } : o)))
    if (detail && detail.id === opp.id) setDetail({ ...detail, isSaved: willSave })
    try {
      const res = await fetch(`/api/opportunities/${opp.id}/bookmark`, {
        method: willSave ? 'POST' : 'DELETE',
        cache: 'no-store',
      })
      if (!res.ok) {
        // Revert
        setList((prev) => prev.map((o) => (o.id === opp.id ? { ...o, isSaved: !willSave } : o)))
        if (detail && detail.id === opp.id) setDetail({ ...detail, isSaved: !willSave })
        throw new Error(`Failed (${res.status})`)
      }
      toast({
        title: willSave ? 'Saved' : 'Removed',
        description: willSave ? `${opp.title} added to your bookmarks.` : `${opp.title} removed from bookmarks.`,
      })
      // If we're viewing saved-only and we just removed a bookmark, refresh to drop it
      if (showSavedOnly && !willSave) {
        setList((prev) => prev.filter((o) => o.id !== opp.id))
      }
    } catch (e) {
      toast({
        title: 'Bookmark failed',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setBookmarkingId(null)
    }
  }

  const skillsArray = skillsInput
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  const removeSkill = (s: string) => {
    setSkillsInput((prev) =>
      prev
        .split(',')
        .map((x) => x.trim())
        .filter((x) => x && x !== s)
        .join(', '),
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Browse Opportunities</h1>
          <p className="text-sm text-muted-foreground">
            Find internships, jobs, and training programs posted by partner companies.
          </p>
        </div>
        {isStudent && (
          <Button
            variant={showSavedOnly ? 'default' : 'outline'}
            onClick={() => setShowSavedOnly((v) => !v)}
          >
            <Bookmark className="h-4 w-4 mr-1.5" />
            {showSavedOnly ? 'Showing saved' : 'Saved Opportunities'}
          </Button>
        )}
      </div>

      {/* Filter bar */}
      {!showSavedOnly && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by title..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
                <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="internship">Internship</SelectItem>
                  <SelectItem value="job">Job</SelectItem>
                  <SelectItem value="training">Training</SelectItem>
                </SelectContent>
              </Select>
              <Select value={experience} onValueChange={(v) => setExperience(v as typeof experience)}>
                <SelectTrigger><SelectValue placeholder="Experience" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All levels</SelectItem>
                  <SelectItem value="entry">Entry</SelectItem>
                  <SelectItem value="junior">Junior</SelectItem>
                  <SelectItem value="mid">Mid</SelectItem>
                  <SelectItem value="senior">Senior</SelectItem>
                </SelectContent>
              </Select>
              <Input
                placeholder="Location (substring)"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
              <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
                <SelectTrigger><SelectValue placeholder="Sort" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Recent</SelectItem>
                  <SelectItem value="match">Best Match</SelectItem>
                </SelectContent>
              </Select>
              <Input
                placeholder="Skills (comma-separated)"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                className="lg:col-span-2"
              />
            </div>

            {skillsArray.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground mr-1">Skill filter:</span>
                {skillsArray.map((s) => (
                  <Badge key={s} variant="secondary" className="text-xs">
                    {s}
                    <button
                      type="button"
                      aria-label={`Remove ${s}`}
                      onClick={() => removeSkill(s)}
                      className="ml-1 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* List */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48" />)}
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
            <p className="font-medium">
              {showSavedOnly ? 'No saved opportunities yet' : 'No opportunities match your filters'}
            </p>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              {showSavedOnly
                ? 'Bookmark opportunities from the browse list to revisit them here.'
                : 'Try clearing the search or changing filters.'}
            </p>
            {showSavedOnly && (
              <Button variant="outline" size="sm" className="mt-2" onClick={() => setShowSavedOnly(false)}>
                Browse all opportunities
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {list.map((o) => {
            const pct = o.matchPercentage != null ? Math.round(o.matchPercentage) : null
            return (
              <Card key={o.id} className="hover:shadow-md transition-shadow flex flex-col">
                <CardContent className="p-4 space-y-3 flex-1 flex flex-col">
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
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Badge className={TYPE_BADGE[o.opportunityType] || 'bg-slate-100 text-slate-700'}>
                        {o.opportunityType}
                      </Badge>
                      {o.isSample && (
                        <Badge variant="outline" className="text-[10px] border-violet-200 text-violet-700">
                          Sample
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    {o.location && (
                      <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{o.location}</span>
                    )}
                    {o.workMode && (
                      <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{o.workMode}</span>
                    )}
                    {o.experienceLevel && (
                      <Badge variant="outline" className={`text-[10px] ${EXP_BADGE[o.experienceLevel] || ''}`}>
                        {o.experienceLevel}
                      </Badge>
                    )}
                    {o._count?.applications != null && (
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" />{o._count.applications} applied</span>
                    )}
                  </div>

                  {/* Match percentage bar (students only) */}
                  {isStudent && pct != null && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Match</span>
                        <span className={cn('font-semibold', matchTextColor(pct))}>{pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className={cn('h-full rounded-full transition-all', matchColor(pct))}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      {(o.matchedSkills?.length || 0) + (o.missingSkills?.length || 0) > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {(o.matchedSkills || []).slice(0, 4).map((s, i) => (
                            <Badge key={`m${i}`} variant="outline" className="text-[10px] border-emerald-200 text-emerald-700">
                              {s}
                            </Badge>
                          ))}
                          {(o.missingSkills || []).slice(0, 3).map((s, i) => (
                            <Badge key={`x${i}`} variant="outline" className="text-[10px] border-rose-200 text-rose-700">
                              {s}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Skills (general preview) */}
                  {(!isStudent || pct == null) && o.opportunitySkills && o.opportunitySkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {o.opportunitySkills.slice(0, 5).map((s, i) => (
                        <Badge key={i} variant="outline" className="text-[10px]">
                          {s.skill.skillName}
                        </Badge>
                      ))}
                      {o.opportunitySkills.length > 5 && (
                        <Badge variant="outline" className="text-[10px]">+{o.opportunitySkills.length - 5}</Badge>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 mt-auto">
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      {money(o) && (
                        <p className="flex items-center gap-1"><DollarSign className="h-3 w-3" />{money(o)}</p>
                      )}
                      {o.applicationDeadline && (
                        <p className="flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" />Due {new Date(o.applicationDeadline).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {o.externalApplyUrl && (
                        <Button
                          size="sm"
                          variant="outline"
                          asChild
                        >
                          <a href={o.externalApplyUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3.5 w-3.5" /> Apply
                          </a>
                        </Button>
                      )}
                      {!o.externalApplyUrl && (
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
                      )}
                      {isStudent && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          aria-label={o.isSaved ? 'Remove bookmark' : 'Bookmark'}
                          disabled={bookmarkingId === o.id}
                          onClick={() => handleBookmark(o)}
                        >
                          {bookmarkingId === o.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : o.isSaved ? (
                            <BookmarkCheck className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Bookmark className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => setDetail(o)}
                    className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                  >
                    View details <ChevronRight className="h-3 w-3" />
                  </button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Detail dialog */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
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
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge className={TYPE_BADGE[detail.opportunityType] || 'bg-slate-100'}>
                  {detail.opportunityType}
                </Badge>
                {detail.experienceLevel && (
                  <Badge variant="outline" className={EXP_BADGE[detail.experienceLevel] || ''}>
                    {detail.experienceLevel} level
                  </Badge>
                )}
                {detail.workMode && <Badge variant="outline">{detail.workMode}</Badge>}
                {detail.location && <Badge variant="outline">{detail.location}</Badge>}
                {detail.vacancies && <Badge variant="outline">{detail.vacancies} openings</Badge>}
                {detail.minimumCgpa && (
                  <Badge variant="outline" className="border-amber-200 text-amber-700">
                    <GraduationCap className="h-3 w-3 mr-0.5" /> Min CGPA {detail.minimumCgpa}
                  </Badge>
                )}
                {detail.isSample && (
                  <Badge variant="outline" className="border-violet-200 text-violet-700">
                    <Sparkles className="h-3 w-3 mr-0.5" /> Sample
                  </Badge>
                )}
              </div>

              {/* Match panel for students */}
              {isStudent && detail.matchPercentage != null && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50/40 p-3 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-emerald-800 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" /> Your match
                    </span>
                    <span className={cn('font-bold', matchTextColor(detail.matchPercentage))}>
                      {Math.round(detail.matchPercentage)}%
                    </span>
                  </div>
                  <Progress value={Math.round(detail.matchPercentage)} className="h-2" />
                  <div className="grid sm:grid-cols-2 gap-2 pt-1">
                    <div>
                      <p className="text-[10px] uppercase font-semibold text-emerald-700 mb-1">Matched Skills</p>
                      <div className="flex flex-wrap gap-1">
                        {(detail.matchedSkills || []).length === 0 ? (
                          <span className="text-xs text-muted-foreground">None</span>
                        ) : (
                          detail.matchedSkills!.map((s, i) => (
                            <Badge key={i} variant="outline" className="text-[10px] border-emerald-200 text-emerald-700">
                              {s}
                            </Badge>
                          ))
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-semibold text-rose-700 mb-1">Missing Skills</p>
                      <div className="flex flex-wrap gap-1">
                        {(detail.missingSkills || []).length === 0 ? (
                          <span className="text-xs text-muted-foreground">None — you meet all required skills!</span>
                        ) : (
                          detail.missingSkills!.map((s, i) => (
                            <Badge key={i} variant="outline" className="text-[10px] border-rose-200 text-rose-700">
                              {s}
                            </Badge>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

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
                    {detail.opportunitySkills.map((s, i) => {
                      const isPreferred = s.importance === 'preferred'
                      return (
                        <Badge
                          key={i}
                          variant="outline"
                          className={
                            isPreferred
                              ? 'text-xs border-amber-200 text-amber-700'
                              : 'text-xs border-emerald-200 text-emerald-700'
                          }
                        >
                          {s.skill.skillName}
                          <span className="ml-1 opacity-60">· {s.importance || 'required'}</span>
                        </Badge>
                      )
                    })}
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
                {isStudent && (
                  <Button
                    variant="outline"
                    onClick={() => handleBookmark(detail)}
                    disabled={bookmarkingId === detail.id}
                  >
                    {bookmarkingId === detail.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : detail.isSaved ? (
                      <BookmarkCheck className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                    {detail.isSaved ? 'Saved' : 'Save'}
                  </Button>
                )}
                {detail.externalApplyUrl ? (
                  <Button asChild>
                    <a href={detail.externalApplyUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4" /> Apply externally
                    </a>
                  </Button>
                ) : (
                  <>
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
                  </>
                )}
              </div>

              {showCover && !detail.externalApplyUrl && (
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
