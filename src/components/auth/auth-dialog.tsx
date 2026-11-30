'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Loader2, GraduationCap, Building2, Briefcase, ShieldCheck,
  MailCheck, Send, ExternalLink, CheckCircle2, AlertCircle,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useMe } from '@/lib/session'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'

interface AuthDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultTab?: 'login' | 'register'
  defaultRole?: 'student' | 'university' | 'industry'
}

interface RegisterResponse {
  ok: boolean
  userId?: string
  role?: string
  verificationSent?: boolean
  devPreviewUrl?: string
  message?: string
  error?: string
}

interface RegisterSuccessState {
  email: string
  message: string
  devPreviewUrl?: string
  verificationSent: boolean
}

const ROLE_LABELS = [
  { value: 'student', label: 'Student', icon: GraduationCap, desc: 'Find internships, build skills, get AI recommendations' },
  { value: 'university', label: 'University', icon: Building2, desc: 'Manage departments, curriculum & skill mapping' },
  { value: 'industry', label: 'Industry', icon: Briefcase, desc: 'Post jobs, discover candidates, recruit' },
]

export function AuthDialog({ open, onOpenChange, defaultTab = 'login', defaultRole = 'student' }: AuthDialogProps) {
  const [tab, setTab] = useState<'login' | 'register'>(defaultTab)
  const [role, setRole] = useState<'student' | 'university' | 'industry'>(defaultRole)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [success, setSuccess] = useState<RegisterSuccessState | null>(null)
  const { toast } = useToast()
  const { refresh } = useMe()
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [universityName, setUniversityName] = useState('')
  const [universityWebsite, setUniversityWebsite] = useState('')
  const [universityAddress, setUniversityAddress] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [companyIndustry, setCompanyIndustry] = useState('')
  const [companyLocation, setCompanyLocation] = useState('')
  const [designation, setDesignation] = useState('')

  const resetFields = () => {
    setEmail(''); setPassword(''); setFullName(''); setRegEmail(''); setRegPassword('')
    setUniversityName(''); setUniversityWebsite(''); setUniversityAddress('')
    setCompanyName(''); setCompanyIndustry(''); setCompanyLocation(''); setDesignation('')
  }

  // Reset the success state whenever the dialog is (re)opened or tab changes
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      // Reset on close
      setSuccess(null)
      resetFields()
    }
    onOpenChange(next)
  }

  const handleLogin = async () => {
    if (!email || !password) {
      toast({ title: 'Missing fields', description: 'Email and password are required', variant: 'destructive' })
      return
    }
    setLoading(true)
    try {
      const res = await signIn('credentials', { email, password, redirect: false })
      if (!res || res.error) {
        toast({ title: 'Login failed', description: 'Invalid email or password', variant: 'destructive' })
        return
      }
      await refresh()
      toast({ title: 'Welcome back!', description: 'Signed in successfully' })
      handleOpenChange(false)
      router.refresh()
    } catch (e) {
      toast({ title: 'Login error', description: e instanceof Error ? e.message : 'Unknown error', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async () => {
    if (!fullName || !regEmail || !regPassword) {
      toast({ title: 'Missing fields', description: 'Name, email and password are required', variant: 'destructive' })
      return
    }
    if (regPassword.length < 6) {
      toast({ title: 'Weak password', description: 'Password must be at least 6 characters', variant: 'destructive' })
      return
    }
    if (role === 'university' && !universityName) {
      toast({ title: 'Missing fields', description: 'University name is required', variant: 'destructive' })
      return
    }
    if (role === 'industry' && !companyName) {
      toast({ title: 'Missing fields', description: 'Company name is required', variant: 'destructive' })
      return
    }
    setLoading(true)
    setSuccess(null)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName, email: regEmail, password: regPassword, role,
          universityName, universityWebsite, universityAddress,
          companyName, companyIndustry, companyLocation, designation,
        }),
      })
      const json: RegisterResponse = await res.json().catch(() => ({ ok: false }))
      if (!res.ok || !json.ok) {
        toast({ title: 'Registration failed', description: json.error || 'Unknown error', variant: 'destructive' })
        return
      }
      // Show the post-registration verification state instead of auto-signing in.
      setSuccess({
        email: regEmail,
        message: json.message || 'Check your email for a verification link.',
        devPreviewUrl: json.devPreviewUrl,
        verificationSent: Boolean(json.verificationSent),
      })
      toast({
        title: 'Account created',
        description: json.verificationSent
          ? 'Verification email sent. Check your inbox.'
          : 'Account created, but the verification email could not be sent.',
        variant: json.verificationSent ? 'default' : 'destructive',
      })
    } catch (e) {
      toast({ title: 'Registration error', description: e instanceof Error ? e.message : 'Unknown error', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (!success?.email) return
    setResending(true)
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: success.email }),
      })
      const data = await res.json().catch(() => ({ ok: false }))
      if (!res.ok || !data.ok) {
        toast({
          title: 'Could not resend verification email',
          description: data.error || 'Please try again later.',
          variant: 'destructive',
        })
        return
      }
      if (data.devPreviewUrl) {
        setSuccess((s) => (s ? { ...s, devPreviewUrl: data.devPreviewUrl } : s))
      }
      toast({
        title: 'Verification email resent',
        description: data.message || `A new link has been sent to ${success.email}.`,
      })
    } catch (e) {
      toast({
        title: 'Resend failed',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setResending(false)
    }
  }

  const fillDemo = (r: 'student' | 'university' | 'industry') => {
    if (r === 'student') { setEmail('aarav.sharma0@student.ac.in'); setPassword('student123') }
    else if (r === 'university') { setEmail('info@nit-surat.ac.in'); setPassword('uni12345') }
    else if (r === 'industry') { setEmail('recruiter@techmahindra.com'); setPassword('recruiter123') }
    setRole(r); setTab('login')
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        {success ? (
          <div className="space-y-5 py-2">
            <DialogHeader>
              <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <MailCheck className="h-7 w-7" />
              </div>
              <DialogTitle className="text-2xl text-center">Account created!</DialogTitle>
              <DialogDescription className="text-center text-sm">
                Check your email for a verification link to activate your account.
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border bg-muted/40 p-4 space-y-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <p className="text-sm">
                  A verification link has been sent to{' '}
                  <span className="font-semibold break-all">{success.email}</span>.
                </p>
              </div>
              {!success.verificationSent && (
                <div className="flex items-start gap-2 mt-2">
                  <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                  <p className="text-xs text-amber-700">
                    The verification email could not be delivered automatically. Use the
                    &ldquo;Resend email&rdquo; button below to try again.
                  </p>
                </div>
              )}
            </div>

            {success.devPreviewUrl && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50/70 p-3">
                <p className="text-xs font-semibold text-emerald-800 mb-1 flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5" /> Dev mode: click to verify
                </p>
                <a
                  href={success.devPreviewUrl}
                  className="text-xs text-emerald-900 underline underline-offset-2 inline-flex items-center gap-1 break-all"
                >
                  {success.devPreviewUrl}
                  <ExternalLink className="h-3 w-3 inline" />
                </a>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleResend}
                disabled={resending}
              >
                {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Resend email
              </Button>
              <Button
                className="flex-1"
                onClick={() => { setSuccess(null); setTab('login'); setEmail(success.email); }}
              >
                I&apos;ve verified — sign in
              </Button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {tab === 'login' ? 'Sign in to AcademiaConnect AI' : 'Create your account'}
              </DialogTitle>
              <DialogDescription>
                Choose your role and access the AI-powered academia–industry collaboration platform.
              </DialogDescription>
            </DialogHeader>

            <Tabs value={tab} onValueChange={(v) => setTab(v as 'login' | 'register')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Sign In</TabsTrigger>
                <TabsTrigger value="register">Register</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="space-y-4 mt-4">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleLogin()} />
                </div>
                <Button onClick={handleLogin} disabled={loading} className="w-full" size="lg">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Sign In
                </Button>

                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground mb-2 text-center">Quick demo access:</p>
                  <div className="grid grid-cols-3 gap-2">
                    <Button variant="outline" size="sm" onClick={() => fillDemo('student')} className="flex items-center gap-1.5 justify-center">
                      <GraduationCap className="h-3.5 w-3.5" /> Student
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => fillDemo('university')} className="flex items-center gap-1.5 justify-center">
                      <Building2 className="h-3.5 w-3.5" /> University
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => fillDemo('industry')} className="flex items-center gap-1.5 justify-center">
                      <Briefcase className="h-3.5 w-3.5" /> Industry
                    </Button>
                  </div>
                  <Button variant="ghost" size="sm" className="w-full mt-2 text-xs" onClick={() => { setEmail('admin@academiaconnect.ai'); setPassword('admin123'); setTab('login'); }}>
                    <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Admin demo
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="register" className="space-y-4 mt-4">
                <div>
                  <Label className="text-sm mb-2 block">I am a...</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {ROLE_LABELS.map((r) => {
                      const Icon = r.icon
                      return (
                        <button
                          key={r.value}
                          type="button"
                          onClick={() => setRole(r.value as typeof role)}
                          className={`flex flex-col items-center gap-1 rounded-lg border p-3 text-center transition ${
                            role === r.value ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:border-muted-foreground/40'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                          <span className="text-xs font-medium">{r.label}</span>
                        </button>
                      )
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {ROLE_LABELS.find((r) => r.value === role)?.desc}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Jane Doe" />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="regEmail">Email</Label>
                    <Input id="regEmail" type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="you@example.com" />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="regPassword">Password</Label>
                  <Input id="regPassword" type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Min 6 characters" />
                </div>

                {role === 'university' && (
                  <div className="space-y-3 rounded-lg border p-3 bg-muted/40">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">University details</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="grid gap-2">
                        <Label htmlFor="uniName">University Name</Label>
                        <Input id="uniName" value={universityName} onChange={(e) => setUniversityName(e.target.value)} placeholder="e.g. National Institute of Technology" />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="uniWeb">Website</Label>
                        <Input id="uniWeb" value={universityWebsite} onChange={(e) => setUniversityWebsite(e.target.value)} placeholder="https://..." />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="uniAddr">Address</Label>
                      <Input id="uniAddr" value={universityAddress} onChange={(e) => setUniversityAddress(e.target.value)} placeholder="City, State" />
                    </div>
                  </div>
                )}

                {role === 'industry' && (
                  <div className="space-y-3 rounded-lg border p-3 bg-muted/40">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Company details</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="grid gap-2">
                        <Label htmlFor="coName">Company Name</Label>
                        <Input id="coName" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Razorpay" />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="coInd">Industry</Label>
                        <Select value={companyIndustry} onValueChange={setCompanyIndustry}>
                          <SelectTrigger id="coInd"><SelectValue placeholder="Select" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="IT Services">IT Services</SelectItem>
                            <SelectItem value="SaaS">SaaS</SelectItem>
                            <SelectItem value="Fintech">Fintech</SelectItem>
                            <SelectItem value="Food Tech">Food Tech</SelectItem>
                            <SelectItem value="E-commerce">E-commerce</SelectItem>
                            <SelectItem value="Manufacturing">Manufacturing</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="grid gap-2">
                        <Label htmlFor="coLoc">Location</Label>
                        <Input id="coLoc" value={companyLocation} onChange={(e) => setCompanyLocation(e.target.value)} placeholder="City" />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="coDes">Your Designation</Label>
                        <Input id="coDes" value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="e.g. Talent Acquisition Lead" />
                      </div>
                    </div>
                  </div>
                )}

                <Button onClick={handleRegister} disabled={loading} className="w-full" size="lg">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create {ROLE_LABELS.find((r) => r.value === role)?.label} Account
                </Button>
              </TabsContent>
            </Tabs>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
