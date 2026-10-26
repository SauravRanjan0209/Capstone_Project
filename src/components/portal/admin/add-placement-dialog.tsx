'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import { Plus, Loader2 } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export interface PlacementStudent {
  id: string
  enrollmentNumber: string | null
  degree: string | null
  graduationYear: number | null
  university: { name: string } | null
  department: { name: string } | null
}
export interface PlacementRow {
  id: string
  packageAmount: number | null
  placementDate: string | null
  student: PlacementStudent | null
  company: { id: string; name: string; industry: string | null } | null
  opportunity: { id: string; title: string } | null
}

interface StudentOption {
  id: string
  enrollmentNumber: string | null
  degree: string | null
  graduationYear: number | null
  university?: { name: string } | null
}
interface OpportunityOption {
  id: string
  title: string
  company: { id: string; name: string } | null
}
interface CompanyOption { id: string; name: string }
interface StudentsResponse { students: StudentOption[] }
interface OpportunitiesResponse { opportunities: OpportunityOption[] }

export function AddPlacementDialog({
  open, onOpenChange, onCreated,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onCreated: (p: PlacementRow) => void
}) {
  const { toast } = useToast()
  const [students, setStudents] = useState<StudentOption[]>([])
  const [opportunities, setOpportunities] = useState<OpportunityOption[]>([])
  const [companies, setCompanies] = useState<CompanyOption[]>([])
  const [loadingOpts, setLoadingOpts] = useState(false)
  const [studentId, setStudentId] = useState('')
  const [companyId, setCompanyId] = useState('')
  const [opportunityId, setOpportunityId] = useState('none')
  const [packageAmount, setPackageAmount] = useState('')
  const [placementDate, setPlacementDate] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    const load = async () => {
      setLoadingOpts(true)
      try {
        const [sRes, oRes] = await Promise.all([
          fetch('/api/students?limit=200', { cache: 'no-store' }),
          fetch('/api/opportunities?limit=200', { cache: 'no-store' }),
        ])
        const sData = (await sRes.json()) as StudentsResponse
        const oData = (await oRes.json()) as OpportunitiesResponse
        if (cancelled) return
        setStudents(sData.students || [])
        setOpportunities(oData.opportunities || [])
        // Build unique companies from opportunities (canonical list — admin GET on companies
        // exists too, but opportunities already join the company; this keeps the dialog
        // self-contained and avoids a third request).
        const companyMap = new Map<string, CompanyOption>()
        for (const o of oData.opportunities || []) {
          if (o.company && !companyMap.has(o.company.id)) {
            companyMap.set(o.company.id, { id: o.company.id, name: o.company.name })
          }
        }
        setCompanies(Array.from(companyMap.values()).sort((a, b) => a.name.localeCompare(b.name)))
      } catch {
        // ignore — user can re-open dialog
      } finally {
        if (!cancelled) setLoadingOpts(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [open])

  useEffect(() => {
    if (!open) {
      setStudentId('')
      setCompanyId('')
      setOpportunityId('none')
      setPackageAmount('')
      setPlacementDate('')
    }
  }, [open])

  const filteredOpportunities = useMemo(() => {
    if (!companyId) return opportunities
    return opportunities.filter((o) => o.company?.id === companyId)
  }, [opportunities, companyId])

  const studentOpt = students.find((s) => s.id === studentId)

  const handleSubmit = async () => {
    if (!studentId || !companyId) {
      toast({ title: 'Missing fields', description: 'Student and company are required.', variant: 'destructive' })
      return
    }
    setSubmitting(true)
    try {
      const body: Record<string, string | number | null> = {
        studentId,
        companyId,
        opportunityId: opportunityId && opportunityId !== 'none' ? opportunityId : null,
      }
      if (packageAmount.trim()) body.packageAmount = Number(packageAmount)
      if (placementDate.trim()) body.placementDate = placementDate
      const res = await fetch('/api/admin/placements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      const data = (await res.json()) as { placement: PlacementRow }
      onCreated(data.placement)
      toast({ title: 'Placement added', description: 'New placement record created.' })
      onOpenChange(false)
    } catch (e) {
      toast({
        title: 'Could not add placement',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Placement</DialogTitle>
          <DialogDescription>
            Create a placement record linking a student to a company.
          </DialogDescription>
        </DialogHeader>

        {loadingOpts ? (
          <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading options...
          </div>
        ) : (
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            <div className="space-y-1.5">
              <Label htmlFor="studentId">Student *</Label>
              <Select value={studentId} onValueChange={setStudentId}>
                <SelectTrigger id="studentId" className="w-full">
                  <SelectValue placeholder="Select a student" />
                </SelectTrigger>
                <SelectContent>
                  {students.length === 0 ? (
                    <SelectItem value="none" disabled>No students available</SelectItem>
                  ) : (
                    students.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.enrollmentNumber || s.degree || s.id}
                        {s.university?.name ? ` · ${s.university.name}` : ''}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {studentOpt && (
                <p className="text-[11px] text-muted-foreground">
                  {studentOpt.degree ?? '—'}
                  {studentOpt.graduationYear ? ` · Class of ${studentOpt.graduationYear}` : ''}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="companyId">Company *</Label>
              <Select
                value={companyId}
                onValueChange={(v) => { setCompanyId(v); setOpportunityId('none') }}
              >
                <SelectTrigger id="companyId" className="w-full">
                  <SelectValue placeholder="Select a company" />
                </SelectTrigger>
                <SelectContent>
                  {companies.length === 0 ? (
                    <SelectItem value="none" disabled>No companies available</SelectItem>
                  ) : (
                    companies.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {companies.length === 0 && (
                <p className="text-[11px] text-amber-700">
                  No companies found. Add a published opportunity first to populate the company list.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="opportunityId">Opportunity (optional)</Label>
              <Select
                value={opportunityId}
                onValueChange={setOpportunityId}
                disabled={!companyId || filteredOpportunities.length === 0}
              >
                <SelectTrigger id="opportunityId" className="w-full">
                  <SelectValue placeholder={
                    companyId
                      ? (filteredOpportunities.length === 0 ? 'No opportunities for this company' : 'Select an opportunity')
                      : 'Select a company first'
                  }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {filteredOpportunities.map((o) => (
                    <SelectItem key={o.id} value={o.id}>{o.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="packageAmount">Package (₹)</Label>
                <Input
                  id="packageAmount"
                  type="number"
                  inputMode="decimal"
                  value={packageAmount}
                  onChange={(e) => setPackageAmount(e.target.value)}
                  placeholder="e.g. 800000"
                />
                <p className="text-[10px] text-muted-foreground">In rupees (e.g. 800000 = 8 LPA)</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="placementDate">Placement Date</Label>
                <Input
                  id="placementDate"
                  type="date"
                  value={placementDate}
                  onChange={(e) => setPlacementDate(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || loadingOpts || !studentId || !companyId}
            className="bg-rose-600 hover:bg-rose-700 text-white"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Plus className="h-4 w-4 mr-1" />}
            Create Placement
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
