'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AuthDialog } from '@/components/auth/auth-dialog'
import {
  GraduationCap, Building2, Briefcase, ShieldCheck, Brain, LineChart,
  FileText, Target, Sparkles, ArrowRight, CheckCircle2, TrendingUp,
  Network, Bot, BarChart3, Layers, Users, Zap,
  Loader2, XCircle, MailCheck, AlertTriangle,
} from 'lucide-react'

type VerifyState =
  | { status: 'idle' }
  | { status: 'verifying'; token: string }
  | { status: 'success'; email?: string; message?: string }
  | { status: 'error'; error: string }

export function Landing() {
  const [authOpen, setAuthOpen] = useState(false)
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login')
  const [authRole, setAuthRole] = useState<'student' | 'university' | 'industry'>('student')
  const [verify, setVerify] = useState<VerifyState>({ status: 'idle' })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    const token = url.searchParams.get('verify')
    if (!token) return
    // Clean the URL so a refresh doesn't re-trigger verification
    url.searchParams.delete('verify')
    window.history.replaceState({}, document.title, url.toString())
    let cancelled = false
    void (async () => {
      // Set verifying state inside the async function (avoids synchronous setState in effect body)
      if (cancelled) return
      setVerify({ status: 'verifying', token })
      try {
        const res = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`, {
          cache: 'no-store',
        })
        const data = await res.json().catch(() => ({}))
        if (cancelled) return
        if (!res.ok || data.ok === false) {
          setVerify({
            status: 'error',
            error: data.error || 'Verification link is invalid or has expired.',
          })
          return
        }
        setVerify({
          status: 'success',
          email: data.email,
          message: data.message,
        })
      } catch (e) {
        if (cancelled) return
        setVerify({
          status: 'error',
          error: e instanceof Error ? e.message : 'Network error during verification.',
        })
      }
    })()
    return () => { cancelled = true }
  }, [])

  const openAuth = (tab: 'login' | 'register', role?: 'student' | 'university' | 'industry') => {
    setAuthTab(tab)
    if (role) setAuthRole(role)
    setAuthOpen(true)
  }

  const portals = [
    { icon: GraduationCap, name: 'Student Portal', desc: 'Build skills, upload resumes, get AI-powered internship recommendations and skill-gap analysis.', color: 'text-emerald-600 bg-emerald-50', role: 'student' as const },
    { icon: Building2, name: 'University Portal', desc: 'Manage departments, courses and subjects. Use AI to map curriculum to industry skills.', color: 'text-violet-600 bg-violet-50', role: 'university' as const },
    { icon: Briefcase, name: 'Industry Portal', desc: 'Publish internships and jobs. Use AI candidate matching to shortlist the best fit.', color: 'text-amber-600 bg-amber-50', role: 'industry' as const },
    { icon: ShieldCheck, name: 'Admin Portal', desc: 'Verify organizations, coordinate placements, and generate platform-wide reports.', color: 'text-rose-600 bg-rose-50', role: 'student' as const },
  ]

  const aiModules = [
    { icon: FileText, name: 'Resume Analysis', desc: 'Upload a resume and get structured skills, summary and recommended roles via AI NLP.' },
    { icon: Network, name: 'AI Skill Mapping', desc: 'Map a subject syllabus to the central skill dictionary with coverage levels and rationale.' },
    { icon: Target, name: 'Skill Gap Analysis', desc: 'Compare student competencies with a target role and get a prioritized action plan.' },
    { icon: Sparkles, name: 'Internship Recommendation', desc: 'Rank eligible opportunities with explainable match scores and concerns.' },
    { icon: Users, name: 'Candidate Matching', desc: 'Recruiters get AI-ranked candidates with fit reasons and shortlist recommendations.' },
    { icon: TrendingUp, name: 'Demand Prediction', desc: 'Forecast next-month industry demand for skills from historical observations.' },
  ]

  const stats = [
    { label: 'Skills tracked', value: '56+' },
    { label: 'Partner companies', value: '8+' },
    { label: 'Universities', value: '3+' },
    { label: 'AI modules', value: '6' },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 via-white to-slate-50">
      {/* Top bar */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Brain className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="font-bold text-base">AcademiaConnect AI</p>
              <p className="text-[10px] text-muted-foreground hidden sm:block">Academia–Industry Collaboration</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => openAuth('login')}>Sign In</Button>
            <Button size="sm" onClick={() => openAuth('register')}>Get Started</Button>
          </div>
        </div>
      </header>

      {/* Email verification status card */}
      {verify.status !== 'idle' && (
        <div className="container mx-auto px-4 pt-4">
          <Card
            className={
              verify.status === 'success'
                ? 'border-emerald-300 bg-emerald-50/70'
                : verify.status === 'error'
                  ? 'border-rose-300 bg-rose-50/70'
                  : 'border-amber-300 bg-amber-50/70'
            }
          >
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div
                className={
                  'shrink-0 rounded-md p-2 ' +
                  (verify.status === 'success'
                    ? 'bg-emerald-100 text-emerald-700'
                    : verify.status === 'error'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-amber-100 text-amber-700')
                }
              >
                {verify.status === 'verifying' && <Loader2 className="h-5 w-5 animate-spin" />}
                {verify.status === 'success' && <MailCheck className="h-5 w-5" />}
                {verify.status === 'error' && <XCircle className="h-5 w-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">
                  {verify.status === 'verifying' && 'Verifying your email…'}
                  {verify.status === 'success' && 'Email verified successfully'}
                  {verify.status === 'error' && 'Verification failed'}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {verify.status === 'verifying' && 'Please wait while we confirm your email address.'}
                  {verify.status === 'success' &&
                    (verify.email
                      ? `Your email ${verify.email} is now verified. You can sign in to access your dashboard.`
                      : verify.message || 'You can now sign in to access your dashboard.')}
                  {verify.status === 'error' && verify.error}
                </p>
              </div>
              {verify.status === 'success' && (
                <Button size="sm" onClick={() => openAuth('login')}>
                  Sign in
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              )}
              {verify.status === 'error' && (
                <Button size="sm" variant="outline" onClick={() => openAuth('register')}>
                  <AlertTriangle className="mr-1.5 h-3.5 w-3.5" />
                  Resend from sign-up
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <Badge variant="outline" className="px-3 py-1 text-xs">
              <Sparkles className="h-3 w-3 mr-1" /> AI-Powered Skill Mapping & Placements
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              Bridging Academia &amp; Industry
              <span className="block bg-gradient-to-r from-emerald-600 via-violet-600 to-amber-600 bg-clip-text text-transparent">
                with Artificial Intelligence
              </span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              An intelligent collaboration platform connecting universities, students, industries, and placement cells.
              Six AI modules power resume analysis, skill mapping, recommendations, and demand forecasting.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <Button size="lg" onClick={() => openAuth('register', 'student')} className="w-full sm:w-auto">
                Get Started as Student <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => openAuth('register', 'industry')} className="w-full sm:w-auto">
                Hire Talent <Briefcase className="ml-2 h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-8 max-w-2xl mx-auto">
              {stats.map((s) => (
                <div key={s.label} className="text-center">
                  <p className="text-2xl md:text-3xl font-bold text-primary">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Portals */}
      <section className="container mx-auto px-4 py-12">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold">Four Independent Portals</h2>
          <p className="text-muted-foreground mt-2">Each role gets a focused dashboard with role-specific AI capabilities.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {portals.map((p) => {
            const Icon = p.icon
            return (
              <Card key={p.name} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${p.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base mt-3">{p.name}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">{p.desc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start px-0 text-primary hover:bg-transparent hover:underline"
                    onClick={() => openAuth('login', p.role)}
                  >
                    Explore portal <ArrowRight className="ml-1 h-3 w-3" />
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>

      {/* AI Modules */}
      <section className="bg-slate-50 border-y py-12">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-3">
              <Bot className="h-3 w-3 mr-1" /> AI Engine
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold">Six AI-Powered Modules</h2>
            <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
              Every recommendation comes with explanations — we don&apos;t just predict, we explain why.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {aiModules.map((m, idx) => {
              const Icon = m.icon
              return (
                <Card key={m.name} className="hover:shadow-md transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <div className="rounded-lg bg-primary/10 p-2 text-primary">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">{m.name}</p>
                          <Badge variant="outline" className="text-[10px]">M{idx + 1}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{m.desc}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container mx-auto px-4 py-12">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold">How It Works</h2>
          <p className="text-muted-foreground mt-2">A simple, AI-assisted workflow for everyone.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: Layers, title: '1. Build your profile', desc: 'Students add skills, upload resumes; universities add curriculum; industries publish opportunities.' },
            { icon: Zap, title: '2. AI analyzes & matches', desc: 'Our six AI modules map skills, find gaps, recommend opportunities, and rank candidates.' },
            { icon: CheckCircle2, title: '3. Connect & get placed', desc: 'Apply, get shortlisted, attend interviews, and get placed — all with explainable AI assistance.' },
          ].map((s) => {
            const Icon = s.icon
            return (
              <div key={s.title} className="text-center space-y-3">
                <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 pb-12">
        <Card className="overflow-hidden border-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
          <CardContent className="p-8 md:p-12 text-center">
            <BarChart3 className="h-10 w-10 mx-auto mb-4 text-emerald-400" />
            <h2 className="text-2xl md:text-3xl font-bold">Ready to bridge the academia–industry gap?</h2>
            <p className="text-slate-300 mt-2 max-w-xl mx-auto">
              Join thousands of students, universities and recruiters using AcademiaConnect AI to make smarter career decisions.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
              <Button size="lg" variant="secondary" onClick={() => openAuth('register', 'student')}>
                Start as Student
              </Button>
              <Button size="lg" variant="outline" className="bg-transparent text-white border-white/30 hover:bg-white/10 hover:text-white" onClick={() => openAuth('register', 'industry')}>
                Hire Talent
              </Button>
              <Button size="lg" variant="ghost" className="text-white hover:bg-white/10" onClick={() => openAuth('register', 'university')}>
                Onboard University
              </Button>
            </div>
            <p className="text-xs text-slate-400 mt-4">No credit card needed. Demo accounts available instantly.</p>
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="grid md:grid-cols-4 gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <Brain className="h-4 w-4" />
                </div>
                <p className="font-bold">AcademiaConnect AI</p>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                An intelligent academia–industry collaboration platform built as an MCA final-year project.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold mb-2">Portals</p>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                <li><button className="hover:text-foreground" onClick={() => openAuth('login', 'student')}>Student</button></li>
                <li><button className="hover:text-foreground" onClick={() => openAuth('login', 'university')}>University</button></li>
                <li><button className="hover:text-foreground" onClick={() => openAuth('login', 'industry')}>Industry</button></li>
                <li><button className="hover:text-foreground" onClick={() => openAuth('login')}>Admin</button></li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold mb-2">AI Modules</p>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                <li>Resume Analysis</li>
                <li>Skill Mapping</li>
                <li>Skill Gap Analysis</li>
                <li>Recommendations</li>
                <li>Candidate Matching</li>
                <li>Demand Prediction</li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold mb-2">Tech Stack</p>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                <li>Next.js 16 · TypeScript</li>
                <li>Prisma · SQLite</li>
                <li>NextAuth · JWT · RBAC</li>
                <li>z-ai-web-dev-sdk</li>
                <li>shadcn/ui · Recharts</li>
              </ul>
            </div>
          </div>
          <div className="border-t mt-6 pt-4 flex flex-col md:flex-row items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} AcademiaConnect AI · MCA Final-Year Project</p>
            <p className="text-xs text-muted-foreground">Bridging Academia &amp; Industry with AI</p>
          </div>
        </div>
      </footer>

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} defaultTab={authTab} defaultRole={authRole} />
    </div>
  )
}
