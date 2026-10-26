'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '@/components/ui/table'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Plus, Loader2, Trash2, Award, Calendar, Building2, GraduationCap,
  IndianRupee, BriefcaseBusiness,
} from 'lucide-react'
import { LoadingState, EmptyState, ErrorState } from '@/components/portal/shared/util'
import { useToast } from '@/hooks/use-toast'
import { AddPlacementDialog, type PlacementRow } from './add-placement-dialog'

interface PlacementsResponse { placements: PlacementRow[] }

function formatPackage(amount: number | null): string {
  if (!amount || amount <= 0) return '—'
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} LPA`
  return `₹${amount.toLocaleString()}`
}

function studentLabel(s: PlacementRow['student']): string {
  if (!s) return 'Unknown student'
  if (s.enrollmentNumber) return s.enrollmentNumber
  if (s.degree) return s.degree
  return s.id
}

export function AdminPlacementsView() {
  const { toast } = useToast()
  const [placements, setPlacements] = useState<PlacementRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<PlacementRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/placements', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const data = (await res.json()) as PlacementsResponse
      setPlacements(data.placements || [])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load placements'
      setError(msg)
      toast({ title: 'Could not load placements', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/placements?id=${deleteTarget.id}`, {
        method: 'DELETE',
        cache: 'no-store',
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      setPlacements((prev) => prev.filter((p) => p.id !== deleteTarget.id))
      toast({
        title: 'Placement deleted',
        description: `Removed placement for ${studentLabel(deleteTarget.student)} at ${deleteTarget.company?.name ?? 'Unknown'}`,
      })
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

  const handleCreated = (placement: PlacementRow) => {
    setPlacements((prev) => {
      const next = [placement, ...prev]
      return next.sort((a, b) => {
        const ad = a.placementDate ? new Date(a.placementDate).getTime() : 0
        const bd = b.placementDate ? new Date(b.placementDate).getTime() : 0
        return bd - ad
      })
    })
  }

  if (loading) return <LoadingState label="Loading placements..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Placements</h1>
          <p className="text-sm text-muted-foreground">
            Manage all placement records across the platform.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="bg-rose-600 hover:bg-rose-700 text-white self-start sm:self-auto">
          <Plus className="h-4 w-4" /> Add Placement
        </Button>
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Placements ({placements.length})</CardTitle>
          <CardDescription>Sorted by most recent placement date.</CardDescription>
        </CardHeader>
        <CardContent>
          {placements.length === 0 ? (
            <EmptyState
              title="No placements yet"
              description="Add a placement record to get started."
              icon={Award}
              action={
                <Button onClick={() => setAddOpen(true)} className="bg-rose-600 hover:bg-rose-700 text-white">
                  <Plus className="h-4 w-4" /> Add Placement
                </Button>
              }
            />
          ) : (
            <div className="max-h-[32rem] overflow-y-auto -mx-2 px-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead className="hidden sm:table-cell">Company</TableHead>
                    <TableHead className="hidden md:table-cell">Role</TableHead>
                    <TableHead>Package</TableHead>
                    <TableHead className="hidden sm:table-cell">Date</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {placements.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-sm">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium flex items-center gap-1">
                            <GraduationCap className="h-3.5 w-3.5 text-violet-600" />
                            {studentLabel(p.student)}
                          </span>
                          <span className="text-[10px] text-muted-foreground truncate">
                            {p.student?.degree ?? '—'}
                            {p.student?.university?.name ? ` · ${p.student.university.name}` : ''}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-sm">
                        <span className="flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 text-rose-600" />
                          <span className="truncate max-w-[160px]">{p.company?.name ?? '—'}</span>
                        </span>
                        {p.company?.industry && (
                          <Badge variant="outline" className="mt-1 bg-violet-50 text-violet-700 border-violet-200 text-[10px]">
                            {p.company.industry}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <BriefcaseBusiness className="h-3.5 w-3.5" />
                          <span className="truncate max-w-[140px]">
                            {p.opportunity?.title ?? '—'}
                          </span>
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">
                        <span className="font-medium flex items-center gap-1">
                          <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
                          {formatPackage(p.packageAmount)}
                        </span>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                        {p.placementDate ? (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(p.placementDate).toLocaleDateString()}
                          </span>
                        ) : '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:text-destructive hover:bg-destructive/5 border-destructive/30"
                          onClick={() => setDeleteTarget(p)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span className="sr-only">Delete placement</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add placement dialog */}
      <AddPlacementDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onCreated={handleCreated}
      />

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete placement?</AlertDialogTitle>
            <AlertDialogDescription>
              You&apos;re about to delete the placement for{' '}
              <strong>{studentLabel(deleteTarget?.student ?? null)}</strong> at{' '}
              <strong>{deleteTarget?.company?.name ?? 'Unknown'}</strong>.
              This action cannot be undone.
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
