'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from '@/components/ui/accordion'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useToast } from '@/hooks/use-toast'
import {
  ClipboardList, Building2, Loader2, Ban,
  CheckCircle2, Sparkles, ChevronDown,
} from 'lucide-react'

interface Application {
  id: string
  applicationStatus: string
  appliedAt: string
  matchScore: number | null
  matchExplanation: string | null
  coverNote?: string | null
  opportunity: {
    id: string
    title: string
    opportunityType: string
    location: string | null
    company: { id: string; name: string } | null
  }
}

const STATUS_BADGE: Record<string, string> = {
  applied: 'bg-slate-100 text-slate-700',
  shortlisted: 'bg-emerald-100 text-emerald-700',
  interview: 'bg-violet-100 text-violet-700',
  selected: 'bg-emerald-600 text-white',
  rejected: 'bg-rose-100 text-rose-700',
  withdrawn: 'bg-amber-100 text-amber-700',
}

const WITHDRAWABLE = new Set(['applied', 'shortlisted', 'interview'])

export function ApplicationsView() {
  const { toast } = useToast()
  const [apps, setApps] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [withdrawTarget, setWithdrawTarget] = useState<Application | null>(null)
  const [withdrawing, setWithdrawing] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/applications', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const data = await res.json()
      setApps(data.applications || [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load applications')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleWithdraw = async () => {
    if (!withdrawTarget) return
    setWithdrawing(true)
    try {
      const res = await fetch(`/api/applications/${withdrawTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ applicationStatus: 'withdrawn' }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      setApps((prev) => prev.map((a) =>
        a.id === withdrawTarget.id ? { ...a, applicationStatus: 'withdrawn' } : a,
      ))
      toast({
        title: 'Application withdrawn',
        description: `Withdrew from ${withdrawTarget.opportunity.title}`,
      })
      setWithdrawTarget(null)
    } catch (e) {
      toast({
        title: 'Could not withdraw',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setWithdrawing(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-64" />
      </div>
    )
  }
  if (error) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="py-6 text-center text-sm text-destructive">{error}</CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Applications</h1>
        <p className="text-sm text-muted-foreground">
          Track the status of every opportunity you&apos;ve applied to.
        </p>
      </div>

      {apps.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center space-y-2">
            <div className="mx-auto w-fit rounded-full bg-muted p-3 text-muted-foreground">
              <ClipboardList className="h-6 w-6" />
            </div>
            <p className="font-medium">No applications yet</p>
            <p className="text-sm text-muted-foreground">
              Browse opportunities and apply — they&apos;ll show up here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Applications ({apps.length})</CardTitle>
            <CardDescription>Click a row to see match details and withdraw if needed.</CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple" className="w-full space-y-2">
              {apps.map((a) => (
                <AccordionItem
                  key={a.id}
                  value={a.id}
                  className="border rounded-md px-3 first:mt-0"
                >
                  <AccordionTrigger className="hover:no-underline py-3">
                    <div className="flex items-center justify-between w-full pr-3 gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium truncate text-sm">{a.opportunity.title}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {a.opportunity?.company?.name ?? 'Unknown'}
                            {' · '}
                            {new Date(a.appliedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {a.matchScore != null && (
                          <Badge variant="outline" className="text-[10px]">
                            {Math.round(a.matchScore)}% match
                          </Badge>
                        )}
                        <Badge className={STATUS_BADGE[a.applicationStatus] || 'bg-slate-100 text-slate-700'}>
                          {a.applicationStatus}
                        </Badge>
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-3 pt-1">
                      <div className="grid sm:grid-cols-3 gap-2 text-xs">
                        <div>
                          <p className="text-muted-foreground">Type</p>
                          <p className="font-medium capitalize">{a.opportunity?.opportunityType}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Location</p>
                          <p className="font-medium">{a.opportunity?.location ?? '—'}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Applied on</p>
                          <p className="font-medium">{new Date(a.appliedAt).toLocaleString()}</p>
                        </div>
                      </div>

                      {a.matchScore != null && (
                        <div className="rounded-md bg-emerald-50/50 border border-emerald-100 p-3">
                          <p className="text-xs font-semibold flex items-center gap-1 text-emerald-700 mb-1">
                            <Sparkles className="h-3 w-3" /> AI Match: {Math.round(a.matchScore)}%
                          </p>
                          {a.matchExplanation && (
                            <p className="text-xs text-muted-foreground">{a.matchExplanation}</p>
                          )}
                        </div>
                      )}

                      {a.coverNote && (
                        <div>
                          <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground mb-1">
                            Your cover note
                          </p>
                          <p className="text-sm whitespace-pre-wrap rounded-md bg-muted/50 p-2">
                            {a.coverNote}
                          </p>
                        </div>
                      )}

                      <div className="flex justify-end">
                        {WITHDRAWABLE.has(a.applicationStatus) ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setWithdrawTarget(a)}
                            className="text-destructive hover:text-destructive hover:bg-destructive/5"
                          >
                            <Ban className="h-3.5 w-3.5" /> Withdraw application
                          </Button>
                        ) : a.applicationStatus === 'selected' ? (
                          <Badge className="bg-emerald-600 text-white">
                            <CheckCircle2 className="h-3 w-3" /> Selected
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            No actions available
                          </span>
                        )}
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}

      <AlertDialog open={!!withdrawTarget} onOpenChange={(o) => !o && setWithdrawTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw application?</AlertDialogTitle>
            <AlertDialogDescription>
              You&apos;re about to withdraw from <strong>{withdrawTarget?.opportunity.title}</strong> at{' '}
              <strong>{withdrawTarget?.opportunity.company?.name}</strong>.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={withdrawing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleWithdraw}
              disabled={withdrawing}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {withdrawing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />}
              Withdraw
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
