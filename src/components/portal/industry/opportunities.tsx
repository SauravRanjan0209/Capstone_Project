'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useToast } from '@/hooks/use-toast'
import {
  Plus, Loader2, Trash2, Users, MapPin, Briefcase, CalendarDays,
  DollarSign, Building2, Eye,
} from 'lucide-react'
import {
  LoadingState, EmptyState, ErrorState,
} from '@/components/portal/shared/util'
import { CreateOpportunityDialog } from './create-opportunity-dialog'
import { OpportunityDetailSheet, type Opportunity } from './opportunity-detail-sheet'

type StatusFilter = 'all' | 'draft' | 'published' | 'closed'

const TYPE_BADGE: Record<string, string> = {
  internship: 'bg-emerald-100 text-emerald-700',
  job: 'bg-amber-100 text-amber-700',
}
const STATUS_BADGE: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  published: 'bg-emerald-100 text-emerald-700',
  closed: 'bg-rose-100 text-rose-700',
}

function money(o: Pick<Opportunity, 'stipend' | 'salaryMin' | 'salaryMax'>): string | null {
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
  const [list, setList] = useState<Opportunity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [detail, setDetail] = useState<Opportunity | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Opportunity | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/industry/opportunities', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const data = await res.json()
      setList(data.opportunities || [])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load opportunities'
      setError(msg)
      toast({ title: 'Could not load opportunities', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleUpdateStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/opportunities/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ status }),
    })
    if (!res.ok) {
      const e = await res.json().catch(() => ({}))
      throw new Error(e.error || `Failed (${res.status})`)
    }
    const data = await res.json()
    setList((prev) => prev.map((o) => (o.id === id ? { ...o, ...data.opportunity } : o)))
    setDetail((prev) => (prev && prev.id === id ? { ...prev, ...data.opportunity } : prev))
    toast({ title: 'Status updated', description: `→ ${status}` })
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/opportunities/${deleteTarget.id}`, {
        method: 'DELETE',
        cache: 'no-store',
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      setList((prev) => prev.filter((o) => o.id !== deleteTarget.id))
      toast({ title: 'Opportunity deleted', description: deleteTarget.title })
      if (detail?.id === deleteTarget.id) setDetail(null)
      setDeleteTarget(null)
    } catch (e) {
      toast({
        title: 'Delete failed',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  const filtered = list.filter((o) => statusFilter === 'all' || o.status === statusFilter)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Opportunities</h1>
          <p className="text-sm text-muted-foreground">
            Manage your internship and job postings.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Post New Opportunity
        </Button>
      </div>

      {/* Filter bar */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="text-sm text-muted-foreground sm:mr-2">
            {filtered.length} of {list.length} opportunities
          </div>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* List */}
      {loading ? (
        <LoadingState label="Loading opportunities..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={list.length === 0 ? 'No opportunities yet' : 'No opportunities match this filter'}
          description={list.length === 0
            ? 'Post your first internship or job to start receiving applications.'
            : 'Try a different status filter.'}
          icon={Briefcase}
          action={list.length === 0 ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Post your first opportunity
            </Button>
          ) : undefined}
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {filtered.map((o) => (
            <Card key={o.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <button
                      onClick={() => setDetail(o)}
                      className="text-left font-semibold leading-tight hover:underline"
                    >
                      {o.title}
                    </button>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Building2 className="h-3 w-3" />
                      {o.opportunityType === 'internship' ? 'Internship' : 'Job'}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge className={TYPE_BADGE[o.opportunityType] || 'bg-slate-100'}>
                      {o.opportunityType}
                    </Badge>
                    <Badge className={STATUS_BADGE[o.status] || 'bg-slate-100 text-slate-700'}>
                      {o.status}
                    </Badge>
                  </div>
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
                  {o.applicationDeadline && (
                    <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />{new Date(o.applicationDeadline).toLocaleDateString()}</span>
                  )}
                </div>

                {o.opportunitySkills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {o.opportunitySkills.slice(0, 5).map((s, i) => (
                      <Badge
                        key={i}
                        variant="outline"
                        className={
                          s.importance === 'required'
                            ? 'text-[10px] border-rose-200 bg-rose-50 text-rose-700'
                            : 'text-[10px] border-amber-200 bg-amber-50 text-amber-700'
                        }
                      >
                        {s.skill.skillName}
                      </Badge>
                    ))}
                    {o.opportunitySkills.length > 5 && (
                      <Badge variant="outline" className="text-[10px]">+{o.opportunitySkills.length - 5} more</Badge>
                    )}
                  </div>
                )}

                {money(o) && (
                  <p className="text-xs flex items-center gap-1 text-emerald-700 font-medium">
                    <DollarSign className="h-3 w-3" />{money(o)}
                  </p>
                )}

                <div className="flex justify-end pt-1">
                  <Button size="sm" variant="outline" onClick={() => setDetail(o)}>
                    <Eye className="h-3.5 w-3.5" /> Manage
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create dialog */}
      <CreateOpportunityDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={load} />

      {/* Detail / manage sheet */}
      <OpportunityDetailSheet
        detail={detail}
        onOpenChange={(o) => !o && setDetail(null)}
        onUpdateStatus={handleUpdateStatus}
        onDelete={(opp) => setDeleteTarget(opp)}
      />

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this opportunity?</AlertDialogTitle>
            <AlertDialogDescription>
              You&apos;re about to permanently delete <strong>{deleteTarget?.title}</strong>
              {' '}along with its applications and skill mappings. This action cannot be undone.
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
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
