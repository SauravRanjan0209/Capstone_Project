'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useMe } from '@/lib/session'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import {
  Brain, LogOut, Menu, User, ChevronRight, GraduationCap, Building2, Briefcase, ShieldCheck,
  LayoutDashboard, FileText, Target, Sparkles, Users, TrendingUp, BookOpen, BriefcaseBusiness,
  ClipboardList, Building, Award, BarChart3, Network, Layers,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Landing } from '@/components/landing/landing'
import { EmailVerificationBanner } from '@/components/auth/email-verification-banner'

export type PortalView =
  // student
  | 'student-dashboard' | 'student-profile' | 'student-skills' | 'student-resume' | 'student-recommendations'
  | 'student-applications' | 'student-opportunities' | 'student-skillgap' | 'student-assistant'
  // university
  | 'uni-dashboard' | 'uni-departments' | 'uni-courses' | 'uni-subjects' | 'uni-mapping' | 'uni-students'
  // industry
  | 'ind-dashboard' | 'ind-opportunities' | 'ind-applications' | 'ind-candidates' | 'ind-company'
  // admin
  | 'admin-dashboard' | 'admin-companies' | 'admin-placements' | 'admin-reports'

interface NavItem {
  id: PortalView
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const ROLE_NAV: Record<string, NavItem[]> = {
  student: [
    { id: 'student-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'student-profile', label: 'My Profile', icon: User },
    { id: 'student-skills', label: 'My Skills', icon: Layers },
    { id: 'student-resume', label: 'Resume Analyzer', icon: FileText },
    { id: 'student-opportunities', label: 'Browse Opportunities', icon: BriefcaseBusiness },
    { id: 'student-recommendations', label: 'AI Recommendations', icon: Sparkles },
    { id: 'student-applications', label: 'My Applications', icon: ClipboardList },
    { id: 'student-skillgap', label: 'Skill Gap Analysis', icon: Target },
    { id: 'student-assistant', label: 'AI Career Assistant', icon: Brain },
  ],
  university: [
    { id: 'uni-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'uni-departments', label: 'Departments', icon: Building },
    { id: 'uni-courses', label: 'Courses', icon: BookOpen },
    { id: 'uni-subjects', label: 'Subjects & Syllabus', icon: FileText },
    { id: 'uni-mapping', label: 'AI Skill Mapping', icon: Network },
    { id: 'uni-students', label: 'Students', icon: Users },
  ],
  industry: [
    { id: 'ind-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ind-opportunities', label: 'Opportunities', icon: BriefcaseBusiness },
    { id: 'ind-applications', label: 'Applications', icon: ClipboardList },
    { id: 'ind-candidates', label: 'AI Candidate Matching', icon: Users },
    { id: 'ind-company', label: 'Company Profile', icon: Building2 },
  ],
  admin: [
    { id: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'admin-companies', label: 'Company Verification', icon: ShieldCheck },
    { id: 'admin-placements', label: 'Placements', icon: Award },
    { id: 'admin-reports', label: 'Reports & Analytics', icon: BarChart3 },
  ],
}

const ROLE_LABEL: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  student: { label: 'Student', icon: GraduationCap, color: 'text-emerald-600 bg-emerald-50' },
  university: { label: 'University', icon: Building2, color: 'text-violet-600 bg-violet-50' },
  industry: { label: 'Industry', icon: Briefcase, color: 'text-amber-600 bg-amber-50' },
  admin: { label: 'Admin', icon: ShieldCheck, color: 'text-rose-600 bg-rose-50' },
}

export function AppShell({
  view, onChangeView, children,
}: {
  view: PortalView
  onChangeView: (v: PortalView) => void
  children: React.ReactNode
}) {
  const { user, loading, logout } = useMe()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="animate-pulse h-12 w-12 mx-auto rounded-xl bg-primary/10 flex items-center justify-center">
            <Brain className="h-6 w-6 text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Landing />
  }

  const nav = ROLE_NAV[user.role] || []
  const roleMeta = ROLE_LABEL[user.role]
  const RoleIcon = roleMeta.icon

  const initials = (user.name || user.email || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-4 h-16 border-b">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Brain className="h-4 w-4" />
        </div>
        <div className="leading-tight">
          <p className="font-bold text-sm">AcademiaConnect</p>
          <p className="text-[10px] text-muted-foreground">AI Platform</p>
        </div>
      </div>

      <div className="p-3 border-b">
        <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-2">
          <div className={cn('rounded-md p-1.5', roleMeta.color)}>
            <RoleIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold truncate">{user.name}</p>
            <p className="text-[10px] text-muted-foreground truncate">{roleMeta.label} Portal</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {nav.map((item) => {
          const Icon = item.icon
          const active = view === item.id
          return (
            <button
              key={item.id}
              onClick={() => { onChangeView(item.id); setMobileNavOpen(false) }}
              className={cn(
                'w-full flex items-center gap-2 rounded-md px-3 py-2 text-sm transition text-left',
                active ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-foreground'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
              {active && <ChevronRight className="h-3 w-3 ml-auto" />}
            </button>
          )
        })}
      </nav>

      <div className="p-3 border-t">
        <Button variant="outline" size="sm" className="w-full" onClick={() => logout()}>
          <LogOut className="h-3.5 w-3.5 mr-2" /> Sign out
        </Button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top bar (mobile) */}
      <header className="md:hidden sticky top-0 z-30 bg-background border-b">
        <div className="flex h-14 items-center justify-between px-3">
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72">
              {SidebarContent}
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            <span className="font-bold text-sm">AcademiaConnect</span>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-xs">{initials}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem disabled className="flex-col items-start">
                <p className="text-xs font-medium">{user.name}</p>
                <p className="text-[10px] text-muted-foreground">{user.email}</p>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => logout()}>
                <LogOut className="h-3.5 w-3.5 mr-2" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar (desktop) */}
        <aside className="hidden md:flex w-64 flex-col bg-background border-r sticky top-0 h-screen">
          {SidebarContent}
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0">
          {!user.isEmailVerified && <EmailVerificationBanner />}
          <div className="hidden md:flex h-14 items-center justify-between px-6 border-b bg-background">
            <div>
              <p className="text-sm font-semibold">
                {nav.find((n) => n.id === view)?.label || 'Dashboard'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="text-xs">
                <RoleIcon className="h-3 w-3 mr-1" /> {roleMeta.label}
              </Badge>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 hover:opacity-80">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                    </Avatar>
                    <div className="text-left hidden lg:block">
                      <p className="text-xs font-medium">{user.name}</p>
                      <p className="text-[10px] text-muted-foreground">{user.email}</p>
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled className="flex-col items-start">
                    <p className="text-xs font-medium">{user.name}</p>
                    <p className="text-[10px] text-muted-foreground">{user.email}</p>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout()}>
                    <LogOut className="h-3.5 w-3.5 mr-2" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <div className="p-4 md:p-6">
            {children}
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t bg-background py-4 px-6 text-center">
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} AcademiaConnect AI · MCA Final-Year Project · Powered by AI
        </p>
      </footer>
    </div>
  )
}

// Re-export TrendingUp so the import in app shell works for tree-shaking
export { TrendingUp }
