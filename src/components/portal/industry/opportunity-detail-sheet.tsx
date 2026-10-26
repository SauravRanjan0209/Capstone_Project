'use client'

import { useEffect, useState } from 'react'
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  Loader2, Trash2, Users, MapPin, CalendarDays, DollarSign,
  Pencil, Briefcase, FileText,
} from 'lucide-react'

export interface Opportunity {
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
  opportunitySkills: { skill: { id: string; skillName: string }; importance: string; weight: number }[]
  _count?: { applications: number }
}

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

interface OpportunityDetailSheetProps {
  detail: Opportunity | null
  onOpenChange: (open: boolean) => void
  onUpdateStatus: (id: string, status: string) => Promise<void>
  onDelete: (opp: Opportunity) => void
}

export function OpportunityDetailSheet({
  detail, onOpenChange, onUpdateStatus, onDelete,
}: OpportunityDetailSheetProps) {
  const [detailStatus, setDetailStatus] = useState<string>(detail?.status || 'published')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    if (detail) setDetailStatus(detail.status)
  }, [detail?.id, detail?.status])

  const handleSave = async () => {
    if (!detail) return
    setUpdating(true)
    try {
      await onUpdateStatus(detail.id, detailStatus)
    } finally {
      setUpdating(false)
    }
  }

  return (
    <Sheet open={!!detail} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-xl overflow-y-auto">
        {detail && (
          <>
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-amber-600" />
                {detail.title}
              </SheetTitle>
              <SheetDescription className="flex items-center gap-2 flex-wrap">
                <Badge className={TYPE_BADGE[detail.opportunityType] || 'bg-slate-100'}>
                  {detail.opportunityType}
                </Badge>
                <Badge className={STATUS_BADGE[detail.status] || 'bg-slate-100 text-slate-700'}>
                  {detail.status}
                </Badge>
                {detail.workMode && <Badge variant="outline">{detail.workMode}</Badge>}
              </SheetDescription>
            </SheetHeader>

            <div className="px-4 pb-4 space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-2 text-xs">
                {detail.location && (
                  <div className="rounded-md bg-muted/50 p-2">
                    <p className="text-[10px] uppercase text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />Location</p>
                    <p className="font-medium">{detail.location}</p>
                  </div>
                )}
                {detail.vacancies != null && (
                  <div className="rounded-md bg-muted/50 p-2">
                    <p className="text-[10px] uppercase text-muted-foreground flex items-center gap-1"><Users className="h-3 w-3" />Vacancies</p>
                    <p className="font-medium">{detail.vacancies}</p>
                  </div>
                )}
                {detail.minimumCgpa != null && (
                  <div className="rounded-md bg-muted/50 p-2">
                    <p className="text-[10px] uppercase text-muted-foreground">Min CGPA</p>
                    <p className="font-medium">{detail.minimumCgpa}</p>
                  </div>
                )}
                {detail.applicationDeadline && (
                  <div className="rounded-md bg-muted/50 p-2">
                    <p className="text-[10px] uppercase text-muted-foreground flex items-center gap-1"><CalendarDays className="h-3 w-3" />Deadline</p>
                    <p className="font-medium">{new Date(detail.applicationDeadline).toLocaleDateString()}</p>
                  </div>
                )}
              </div>

              {money(detail) && (
                <p className="text-sm font-medium text-emerald-700 flex items-center gap-1">
                  <DollarSign className="h-4 w-4" />{money(detail)}
                </p>
              )}

              {detail.description && (
                <div>
                  <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground mb-1">
                    Description
                  </p>
                  <p className="text-sm whitespace-pre-wrap">{detail.description}</p>
                </div>
              )}

              {detail.opportunitySkills.length > 0 && (
                <div>
                  <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground mb-1.5">
                    Required & Preferred Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.opportunitySkills.map((s, i) => (
                      <Badge
                        key={i}
                        variant="outline"
                        className={
                          s.importance === 'required'
                            ? 'border-rose-200 bg-rose-50 text-rose-700 gap-1'
                            : 'border-amber-200 bg-amber-50 text-amber-700 gap-1'
                        }
                      >
                        {s.skill.skillName}
                        <span className="text-[9px] uppercase opacity-70">{s.importance}</span>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2 rounded-md border p-3 bg-muted/30">
                <p className="text-xs font-semibold flex items-center gap-1">
                  <Pencil className="h-3 w-3" /> Change status
                </p>
                <div className="flex gap-2">
                  <Select value={detailStatus} onValueChange={setDetailStatus}>
                    <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={updating || detailStatus === detail.status}
                  >
                    {updating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    Save
                  </Button>
                </div>
              </div>

              <a
                href={`/api/applications?opportunityId=${detail.id}`}
                target="_blank"
                rel="noreferrer"
                className="block rounded-md border border-emerald-200 bg-emerald-50/50 p-3 text-sm hover:bg-emerald-50"
              >
                <p className="font-medium text-emerald-700 flex items-center gap-1.5">
                  <Users className="h-4 w-4" /> View Applicants ({detail._count?.applications ?? 0})
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Open the Applications tab and filter by this opportunity.
                </p>
              </a>
            </div>

            <SheetFooter className="flex-row gap-2">
              <Button
                variant="outline" size="sm"
                className="text-destructive hover:text-destructive hover:bg-destructive/5"
                onClick={() => onDelete(detail)}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
              <Button size="sm" variant="secondary" onClick={() => onOpenChange(false)}>
                <FileText className="h-3.5 w-3.5" /> Close
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
