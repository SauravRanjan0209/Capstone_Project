'use client'

import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Building2, Globe, MapPin, ShieldCheck, ShieldAlert,
  Briefcase, Phone, Mail, FileText, Info,
} from 'lucide-react'
import { useMe } from '@/lib/session'
import { EmptyState } from '@/components/portal/shared/util'

export function CompanyProfileView() {
  const { user, loading } = useMe()
  const company = user?.industryUser?.company
  const industryUser = user?.industryUser

  if (loading || !user) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-64" />
        <Skeleton className="h-40" />
      </div>
    )
  }

  if (!company || !industryUser) {
    return (
      <EmptyState
        title="Company profile not found"
        description="Your recruiter account isn't linked to a company yet. Please contact an administrator."
        icon={Building2}
      />
    )
  }

  const isVerified = company.isVerified

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Company Profile</h1>
        <p className="text-sm text-muted-foreground">
          Read-only view of your company details. Verification is managed by platform admins.
        </p>
      </div>

      {/* Hero card */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="bg-gradient-to-br from-amber-50 via-white to-emerald-50/60 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              <div className="h-16 w-16 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Building2 className="h-8 w-8" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-bold tracking-tight">{company.name}</h2>
                  {isVerified ? (
                    <Badge className="bg-emerald-100 text-emerald-700 gap-1">
                      <ShieldCheck className="h-3.5 w-3.5" /> Verified
                    </Badge>
                  ) : (
                    <Badge className="bg-amber-100 text-amber-700 gap-1">
                      <ShieldAlert className="h-3.5 w-3.5" /> Pending verification
                    </Badge>
                  )}
                </div>
                {company.industry && (
                  <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5" />
                    {company.industry}
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detail grid */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Company details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Info className="h-4 w-4 text-amber-600" /> Company Details
            </CardTitle>
            <CardDescription>Public information shown to candidates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <DetailRow
              icon={<Building2 className="h-4 w-4" />}
              label="Company name"
              value={company.name}
            />
            <DetailRow
              icon={<Briefcase className="h-4 w-4" />}
              label="Industry"
              value={company.industry || '—'}
            />
            {company.website && (
              <DetailRow
                icon={<Globe className="h-4 w-4" />}
                label="Website"
                value={
                  <a
                    href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-amber-700 hover:underline break-all"
                  >
                    {company.website}
                  </a>
                }
              />
            )}
            {company.location && (
              <DetailRow
                icon={<MapPin className="h-4 w-4" />}
                label="Location"
                value={company.location}
              />
            )}
            <DetailRow
              icon={isVerified ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
              label="Verification status"
              value={
                <Badge className={isVerified ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>
                  {isVerified ? 'Verified' : 'Pending verification'}
                </Badge>
              }
            />
          </CardContent>
        </Card>

        {/* Recruiter (you) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4 text-violet-600" /> Your Recruiter Profile
            </CardTitle>
            <CardDescription>How you appear on this company&apos;s account</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <DetailRow
              icon={<Mail className="h-4 w-4" />}
              label="Name"
              value={user.name}
            />
            <DetailRow
              icon={<Mail className="h-4 w-4" />}
              label="Email"
              value={user.email}
            />
            <DetailRow
              icon={<Briefcase className="h-4 w-4" />}
              label="Designation"
              value={industryUser.designation || '—'}
            />
            {industryUser.phone && (
              <DetailRow
                icon={<Phone className="h-4 w-4" />}
                label="Phone"
                value={industryUser.phone}
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Description */}
      {company.description && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4 text-emerald-600" /> About the Company
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{company.description}</p>
          </CardContent>
        </Card>
      )}

      {/* Status banner */}
      {!isVerified && (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="rounded-md bg-amber-100 text-amber-700 p-2 shrink-0">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-800">Verification pending</p>
              <p className="text-xs text-amber-700 mt-0.5">
                Your company is awaiting verification by platform admins. Once verified, your opportunities will display the verified badge to candidates.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Read-only notice */}
      <Card className="border-dashed">
        <CardContent className="p-4 flex items-center gap-3">
          <Info className="h-4 w-4 text-muted-foreground shrink-0" />
          <p className="text-xs text-muted-foreground">
            Company information is read-only. To update details or request re-verification, contact your platform administrator.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

function DetailRow({
  icon, label, value,
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-3 py-1.5 border-b last:border-0">
      <div className="text-muted-foreground mt-0.5">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground">{label}</p>
        <div className="text-sm font-medium mt-0.5 break-words">{value}</div>
      </div>
    </div>
  )
}
