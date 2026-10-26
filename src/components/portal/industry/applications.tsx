'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  Accordion,
} from '@/components/ui/accordion'
import { useToast } from '@/hooks/use-toast'
import {
  ClipboardList, Users,
} from 'lucide-react'
import {
  LoadingState, EmptyState, ErrorState,
} from '@/components/portal/shared/util'
import { ApplicationRow, type Application } from './application-row'

interface OwnOpportunity {
  id: string
  title: string
}

const STATUSES: { value: string; label: string }[] = [
  { value: 'applied', label: 'Applied' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'interview', label: 'Interview' },
  { value: 'selected', label: 'Selected' },
  { value: 'rejected', label: 'Rejected' },
]

export function IndustryApplicationsView() {
  const { toast } = useToast()
  const [apps, setApps] = useState<Application[]>([])
  const [ownOpps, setOwnOpps] = useState<OwnOpportunity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [oppFilter, setOppFilter] = useState<string>('all')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (oppFilter !== 'all') params.set('opportunityId', oppFilter)
      const [appsRes, oppsRes] = await Promise.all([
        fetch(`/api/applications?${params.toString()}`, { cache: 'no-store' }),
        fetch('/api/industry/opportunities', { cache: 'no-store' }),
      ])
      if (!appsRes.ok) throw new Error(`Failed (${appsRes.status})`)
      const appsData = await appsRes.json()
      setApps(appsData.applications || [])
      if (oppsRes.ok) {
        const oppsData = await oppsRes.json()
        setOwnOpps(oppsData.opportunities || [])
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load applications'
      setError(msg)
      toast({ title: 'Could not load applications', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [statusFilter, oppFilter])

  const updateStatus = async (app: Application, nextStatus: string) => {
    setUpdatingId(app.id)
    try {
      const res = await fetch(`/api/applications/${app.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ applicationStatus: nextStatus }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      setApps((prev) => prev.map((a) =>
        a.id === app.id ? { ...a, applicationStatus: nextStatus } : a,
      ))
      toast({ title: 'Status updated', description: `Application → ${nextStatus}` })
    } catch (e) {
      toast({
        title: 'Update failed',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Applications</h1>
        <p className="text-sm text-muted-foreground">
          Review applicants across all your opportunities and move them through your pipeline.
        </p>
      </div>

      {/* Filter bar */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="text-sm text-muted-foreground sm:mr-2">
            {apps.length} application{apps.length === 1 ? '' : 's'}
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={oppFilter} onValueChange={setOppFilter}>
            <SelectTrigger className="w-full sm:w-60"><SelectValue placeholder="Opportunity" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All opportunities</SelectItem>
              {ownOpps.map((o) => (
                <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* List */}
      {loading ? (
        <LoadingState label="Loading applications..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : apps.length === 0 ? (
        <EmptyState
          title="No applications found"
          description="No applications match your current filters. Publish opportunities and share them with students to start receiving applications."
          icon={ClipboardList}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-amber-600" /> All Applications
            </CardTitle>
            <CardDescription>Click a row to see the candidate profile and AI match insights.</CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple" className="w-full space-y-2">
              {apps.map((a) => (
                <ApplicationRow
                  key={a.id}
                  app={a}
                  updating={updatingId === a.id}
                  onStatusChange={updateStatus}
                />
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
