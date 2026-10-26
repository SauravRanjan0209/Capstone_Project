'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Loader2, GraduationCap, Building2, Briefcase, ShieldCheck } from 'lucide-react'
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

const ROLE_LABELS = [
  { value: 'student', label: 'Student', icon: GraduationCap, desc: 'Find internships, build skills, get AI recommendations' },
  { value: 'university', label: 'University', icon: Building2, desc: 'Manage departments, curriculum & skill mapping' },
  { value: 'industry', label: 'Industry', icon: Briefcase, desc: 'Post jobs, discover candidates, recruit' },
]

export function AuthDialog({ open, onOpenChange, defaultTab = 'login', defaultRole = 'student' }: AuthDialogProps) {
  const [tab, setTab] = useState<'login' | 'register'>(defaultTab)
  const [role, setRole] = useState<'student' | 'university' | 'industry'>(defaultRole)
  const [loading, setLoading] = useState(false)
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
      onOpenChange(false)
      resetFields()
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
      const json = await res.json()
      if (!res.ok) {
        toast({ title: 'Registration failed', description: json.error || 'Unknown error', variant: 'destructive' })
        return
      }
      const loginRes = await signIn('credentials', { email: regEmail, password: regPassword, redirect: false })
      if (!loginRes || loginRes.error) {
        toast({ title: 'Account created', description: 'Please sign in with your new credentials' })
        setTab('login'); setEmail(regEmail); return
      }
      await refresh()
      toast({ title: 'Welcome aboard!', description: 'Account created successfully' })
      onOpenChange(false); resetFields(); router.refresh()
    } catch (e) {
      toast({ title: 'Registration error', description: e instanceof Error ? e.message : 'Unknown error', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (r: 'student' | 'university' | 'industry') => {
    if (r === 'student') { setEmail('aarav.sharma0@student.ac.in'); setPassword('student123') }
    else if (r === 'university') { setEmail('info@nit-surat.ac.in'); setPassword('uni12345') }
    else if (r === 'industry') { setEmail('recruiter@techmahindra.com'); setPassword('recruiter123') }
    setRole(r); setTab('login')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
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
      </DialogContent>
    </Dialog>
  )
}
