'use client'

import { useState } from 'react'
import { useMe } from '@/lib/session'
import { AppShell, type PortalView } from '@/components/layout/app-shell'
import { StudentPortal } from '@/components/portal/student'
import { UniversityPortal } from '@/components/portal/university'
import { IndustryPortal } from '@/components/portal/industry'
import { AdminPortal } from '@/components/portal/admin'
import { Landing } from '@/components/landing/landing'
import { Brain } from 'lucide-react'

export default function Home() {
  return <AppInner />
}

function AppInner() {
  const { user, loading } = useMe()
  const [view, setView] = useState<PortalView>('student-dashboard')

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

  // Pick the initial view based on role
  const initialView: PortalView =
    user.role === 'student' ? 'student-dashboard' :
    user.role === 'university' ? 'uni-dashboard' :
    user.role === 'industry' ? 'ind-dashboard' :
    'admin-dashboard'

  // Validate that the view matches the role; reset otherwise
  const prefix = user.role === 'university' ? 'uni-' : user.role === 'industry' ? 'ind-' : user.role === 'admin' ? 'admin-' : 'student-'
  const currentView = view.startsWith(prefix) ? view : initialView

  return (
    <AppShell view={currentView} onChangeView={setView}>
      {user.role === 'student' && (
        <StudentPortal
          view={currentView as Extract<PortalView, `student-${string}`>}
          onNavigate={(v) => setView(v as PortalView)}
        />
      )}
      {user.role === 'university' && <UniversityPortal view={currentView as Extract<PortalView, `uni-${string}`>} />}
      {user.role === 'industry' && <IndustryPortal view={currentView as Extract<PortalView, `ind-${string}`>} />}
      {user.role === 'admin' && <AdminPortal view={currentView as Extract<PortalView, `admin-${string}`>} />}
    </AppShell>
  )
}
