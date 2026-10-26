'use client'

import { useEffect, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { useMe } from '@/lib/session'
import { useToast } from '@/hooks/use-toast'
import {
  Save, GraduationCap, Building2, Mail, Phone, MapPin, Hash, Loader2, User,
} from 'lucide-react'

interface ProfileForm {
  degree: string
  graduationYear: string
  cgpa: string
  bio: string
  phone: string
  location: string
  enrollmentNumber: string
}

export function ProfileView() {
  const { user, loading, refresh } = useMe()
  const { toast } = useToast()
  const student = user?.student

  const [form, setForm] = useState<ProfileForm>({
    degree: '',
    graduationYear: '',
    cgpa: '',
    bio: '',
    phone: '',
    location: '',
    enrollmentNumber: '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (student) {
      setForm({
        degree: student.degree ?? '',
        graduationYear: student.graduationYear ? String(student.graduationYear) : '',
        cgpa: student.cgpa != null ? String(student.cgpa) : '',
        bio: student.bio ?? '',
        phone: student.phone ?? '',
        location: student.location ?? '',
        enrollmentNumber: student.enrollmentNumber ?? '',
      })
    }
  }, [student])

  if (loading || !user) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <div className="grid lg:grid-cols-3 gap-4">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    )
  }
  if (!student) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="py-8 text-center text-sm text-destructive">
          Student profile not found. Please contact your university administrator.
        </CardContent>
      </Card>
    )
  }

  const set = (k: keyof ProfileForm, v: string) => setForm((p) => ({ ...p, [k]: v }))

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        degree: form.degree.trim() || null,
        graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
        cgpa: form.cgpa ? Number(form.cgpa) : null,
        bio: form.bio.trim() || null,
        phone: form.phone.trim() || null,
        location: form.location.trim() || null,
        enrollmentNumber: form.enrollmentNumber.trim() || null,
      }
      const res = await fetch(`/api/students/${student.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || `Failed (${res.status})`)
      }
      await refresh()
      toast({ title: 'Profile updated', description: 'Your changes have been saved.' })
    } catch (e) {
      toast({
        title: 'Could not save profile',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
        <p className="text-sm text-muted-foreground">
          Update your academic and contact information. Recruiters see this when you apply.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Editable fields */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4 text-emerald-600" /> Academic & Contact
            </CardTitle>
            <CardDescription>Editable fields. Click save when done.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="degree">Degree</Label>
                <Input
                  id="degree"
                  placeholder="e.g. MCA"
                  value={form.degree}
                  onChange={(e) => set('degree', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="graduationYear">Graduation Year</Label>
                <Input
                  id="graduationYear"
                  type="number"
                  placeholder="2026"
                  value={form.graduationYear}
                  onChange={(e) => set('graduationYear', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cgpa">CGPA</Label>
                <Input
                  id="cgpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  placeholder="8.5"
                  value={form.cgpa}
                  onChange={(e) => set('cgpa', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="enrollmentNumber">Enrollment Number</Label>
                <Input
                  id="enrollmentNumber"
                  placeholder="e.g. MCA2024001"
                  value={form.enrollmentNumber}
                  onChange={(e) => set('enrollmentNumber', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  placeholder="+91 9876543210"
                  value={form.phone}
                  onChange={(e) => set('phone', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  placeholder="City, State"
                  value={form.location}
                  onChange={(e) => set('location', e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                rows={4}
                placeholder="A short professional summary — your interests, strengths, and goals."
                value={form.bio}
                onChange={(e) => set('bio', e.target.value)}
              />
            </div>
            <div className="flex justify-end pt-2">
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save changes
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Read-only summary */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Affiliation</CardTitle>
            <CardDescription>Read-only institutional details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-violet-50 text-violet-600 p-2">
                <Building2 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">University</p>
                <p className="font-medium truncate">{student.university?.name ?? 'Not assigned'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-emerald-50 text-emerald-600 p-2">
                <GraduationCap className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Department</p>
                <p className="font-medium truncate">{student.department?.name ?? 'Not assigned'}</p>
              </div>
            </div>
            <Separator />
            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="font-medium truncate">{user.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="font-medium">{form.phone || '—'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Location</p>
                <p className="font-medium">{form.location || '—'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Hash className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs text-muted-foreground">Enrollment #</p>
                <p className="font-medium">{form.enrollmentNumber || '—'}</p>
              </div>
            </div>
            <Separator />
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-xs">{form.degree || 'No degree'}</Badge>
              {form.graduationYear && (
                <Badge variant="outline" className="text-xs">Class of {form.graduationYear}</Badge>
              )}
              {form.cgpa && (
                <Badge variant="outline" className="text-xs">CGPA {form.cgpa}</Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
