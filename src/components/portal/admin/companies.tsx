'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from '@/components/ui/table'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  Building2, ShieldCheck, ShieldAlert, Search, Loader2,
  ExternalLink, MapPin, BriefcaseBusiness, Users, Award, ChevronDown,
} from 'lucide-react'
import { LoadingState, ErrorState } from '@/components/portal/shared/util'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

interface CompanyRow {
  id: string
  name: string
  industry: string | null
  website: string | null
  location: string | null
  description: string | null
  isVerified: boolean
  createdAt: string
  _count: { opportunities: number; placements: number; industryUsers: number }
}

interface CompaniesResponse { companies: CompanyRow[] }

const FILTERS = [
  { value: 'all', label: 'All Companies' },
  { value: 'verified', label: 'Verified' },
  { value: 'pending', label: 'Pending' },
] as const
type FilterValue = (typeof FILTERS)[number]['value']

export function AdminCompaniesView() {
  const { toast } = useToast()
  const [companies, setCompanies] = useState<CompanyRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterValue>('all')
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/companies', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed (${res.status})`)
      const data = (await res.json()) as CompaniesResponse
      setCompanies(data.companies || [])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load companies'
      setError(msg)
      toast({ title: 'Could not load companies', description: msg, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return companies.filter((c) => {
      if (filter === 'verified' && !c.isVerified) return false
      if (filter === 'pending' && c.isVerified) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        (c.industry?.toLowerCase().includes(q) ?? false) ||
        (c.location?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [companies, search, filter])

  const toggleVerify = async (company: CompanyRow, nextVerified: boolean) => {
    setUpdatingId(company.id)
    try {
      const res = await fetch('/api/admin/companies', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ id: company.id, isVerified: nextVerified }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      setCompanies((prev) => prev.map((c) =>
        c.id === company.id ? { ...c, isVerified: nextVerified } : c,
      ))
      toast({
        title: nextVerified ? 'Company verified' : 'Verification revoked',
        description: `${company.name} is now ${nextVerified ? 'verified' : 'pending review'}`,
      })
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

  if (loading) return <LoadingState label="Loading companies..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  const pendingCount = companies.filter((c) => !c.isVerified).length
  const verifiedCount = companies.length - pendingCount

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Company Verification</h1>
        <p className="text-sm text-muted-foreground">
          Review and verify companies registered on the platform.
        </p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase text-muted-foreground">Total</p>
            <p className="text-2xl font-bold mt-1">{companies.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-600" /> Verified
            </p>
            <p className="text-2xl font-bold mt-1 text-emerald-700">{verifiedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase text-muted-foreground flex items-center gap-1">
              <ShieldAlert className="h-3 w-3 text-amber-600" /> Pending
            </p>
            <p className="text-2xl font-bold mt-1 text-amber-700">{pendingCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter bar */}
      <Card>
        <CardContent className="p-3 sm:p-4 flex flex-col sm:flex-row gap-2 sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, industry, location..."
              className="pl-8"
            />
          </div>
          <Select value={filter} onValueChange={(v) => setFilter(v as FilterValue)}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FILTERS.map((f) => (
                <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Companies ({filtered.length})</CardTitle>
          <CardDescription>Click a row to see full description and details.</CardDescription>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No companies match the current filters.
            </div>
          ) : (
            <div className="max-h-[32rem] overflow-y-auto -mx-2 px-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[200px]">Company</TableHead>
                    <TableHead className="hidden md:table-cell">Industry</TableHead>
                    <TableHead className="hidden lg:table-cell">Location</TableHead>
                    <TableHead className="hidden sm:table-cell text-center">Opps</TableHead>
                    <TableHead className="hidden sm:table-cell text-center">Recruiters</TableHead>
                    <TableHead className="hidden md:table-cell text-center">Placements</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((c) => (
                    <CompanyRowItem
                      key={c.id}
                      company={c}
                      expanded={expandedId === c.id}
                      onToggleExpand={() =>
                        setExpandedId((prev) => (prev === c.id ? null : c.id))
                      }
                      updating={updatingId === c.id}
                      onToggleVerify={toggleVerify}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function CompanyRowItem({
  company, expanded, onToggleExpand, updating, onToggleVerify,
}: {
  company: CompanyRow
  expanded: boolean
  onToggleExpand: () => void
  updating: boolean
  onToggleVerify: (c: CompanyRow, next: boolean) => void
}) {
  return (
    <>
      <TableRow
        className="cursor-pointer hover:bg-muted/40"
        onClick={onToggleExpand}
      >
        <TableCell className="font-medium text-sm">
          <div className="flex items-center gap-2 min-w-0">
            <div className="rounded-md bg-rose-50 text-rose-600 p-1.5 shrink-0">
              <Building2 className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <p className="font-medium truncate text-sm flex items-center gap-1">
                {company.name}
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center text-rose-600 hover:underline"
                    aria-label="Open website"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </p>
              <p className="text-[11px] text-muted-foreground truncate md:hidden">
                {company.industry ?? 'Industry not set'}
              </p>
            </div>
          </div>
        </TableCell>
        <TableCell className="hidden md:table-cell text-xs">
          {company.industry ? (
            <Badge variant="outline" className="bg-violet-50 text-violet-700 border-violet-200">
              {company.industry}
            </Badge>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </TableCell>
        <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
          {company.location || '—'}
        </TableCell>
        <TableCell className="hidden sm:table-cell text-center text-sm">
          {company._count.opportunities}
        </TableCell>
        <TableCell className="hidden sm:table-cell text-center text-sm">
          {company._count.industryUsers}
        </TableCell>
        <TableCell className="hidden md:table-cell text-center text-sm">
          {company._count.placements}
        </TableCell>
        <TableCell className="text-center">
          {company.isVerified ? (
            <Badge className="bg-emerald-100 text-emerald-700">
              <ShieldCheck className="h-3 w-3 mr-0.5" /> Verified
            </Badge>
          ) : (
            <Badge className="bg-amber-100 text-amber-700">
              <ShieldAlert className="h-3 w-3 mr-0.5" /> Pending
            </Badge>
          )}
        </TableCell>
        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-end gap-1">
            <Button
              size="sm"
              variant={company.isVerified ? 'outline' : 'default'}
              disabled={updating}
              onClick={() => onToggleVerify(company, !company.isVerified)}
              className={company.isVerified
                ? 'text-amber-700 border-amber-300 hover:bg-amber-50'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'}
            >
              {updating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : company.isVerified ? (
                <ShieldAlert className="h-3.5 w-3.5" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
              <span className="ml-1 hidden sm:inline">
                {company.isVerified ? 'Revoke' : 'Verify'}
              </span>
            </Button>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-muted-foreground transition-transform shrink-0',
                expanded && 'rotate-180',
              )}
            />
          </div>
        </TableCell>
      </TableRow>
      {expanded && (
        <TableRow className="bg-muted/20 hover:bg-muted/20">
          <TableCell colSpan={8} className="p-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground mb-1">
                  About
                </p>
                <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                  {company.description || 'No description provided.'}
                </p>
              </div>
              <div className="space-y-1.5 text-sm">
                <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground">
                  Details
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  {company.location || '—'}
                </p>
                <p className="flex items-center gap-1.5">
                  <BriefcaseBusiness className="h-3.5 w-3.5 text-muted-foreground" />
                  {company.industry || '—'}
                </p>
                <p className="flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-muted-foreground" />
                  {company._count.placements} placement(s)
                </p>
                <p className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  {company._count.industryUsers} recruiter(s)
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  Registered: {new Date(company.createdAt).toLocaleDateString()}
                </p>
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-rose-600 hover:underline inline-flex items-center gap-1 text-sm"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Visit website
                  </a>
                )}
              </div>
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  )
}
