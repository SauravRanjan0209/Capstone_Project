'use client'

import { SessionProvider, signOut } from 'next-auth/react'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Role } from '@/lib/api-auth'

// ---------------- Types ----------------
export interface StudentSkill {
  id: string
  proficiency: string
  confidenceScore: number | null
  verified: boolean
  source: string
  skill: { id: string; skillName: string; category: string | null }
}

export interface ResumeSummary {
  id: string
  fileName: string
  fileExtension?: string
  fileSize?: number
  analysisStatus: string
  uploadedAt: string
  isActive?: boolean
}

export interface StudentProfile {
  id: string
  enrollmentNumber: string | null
  degree: string | null
  graduationYear: number | null
  cgpa: number | null
  bio: string | null
  phone: string | null
  location: string | null
  universityId: string
  departmentId: string | null
  university?: { id: string; name: string }
  department?: { id: string; name: string } | null
  skills?: StudentSkill[]
  resumes?: ResumeSummary[]
  _count?: { applications: number; recommendations: number; placements: number }
}

export interface UniversityProfile {
  id: string
  name: string
  email: string | null
  website: string | null
  address: string | null
  _count?: { departments: number; students: number }
}

export interface CompanyProfile {
  id: string
  name: string
  industry: string | null
  website: string | null
  location: string | null
  description: string | null
  isVerified: boolean
}

export interface IndustryUserProfile {
  id: string
  companyId: string
  designation: string | null
  phone: string | null
  company: CompanyProfile
}

export interface CurrentUser {
  id: string
  email: string
  name: string
  role: Role
  isEmailVerified: boolean
  student?: StudentProfile
  university?: UniversityProfile
  industryUser?: IndustryUserProfile
  savedOpportunityIds?: string[]
}

// ---------------- Session bridge ----------------
export interface AppSession {
  user: {
    id: string
    email: string
    name: string
    role: Role
  }
}

// ---------------- Me context ----------------
interface MeContextValue {
  user: CurrentUser | null
  loading: boolean
  refresh: () => Promise<void>
  logout: () => Promise<void>
}

const MeContext = createContext<MeContextValue | undefined>(undefined)

export function MeProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = async () => {
    try {
      const res = await fetch('/api/me', { cache: 'no-store' })
      if (!res.ok) {
        setUser(null)
        return
      }
      const data = await res.json()
      setUser(data.user || null)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    setUser(null)
    // Clear client state first so UI updates immediately
    await signOut({ redirect: false, callbackUrl: '/' }).catch(() => null)
    setUser(null)
    if (typeof window !== 'undefined') window.location.href = '/'
  }

  useEffect(() => {
    refresh()
  }, [])

  return (
    <MeContext.Provider value={{ user, loading, refresh, logout }}>{children}</MeContext.Provider>
  )
}

export function useMe() {
  const ctx = useContext(MeContext)
  if (!ctx) throw new Error('useMe must be used within MeProvider')
  return ctx
}

// ---------------- Combined provider ----------------
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <MeProvider>{children}</MeProvider>
    </SessionProvider>
  )
}
