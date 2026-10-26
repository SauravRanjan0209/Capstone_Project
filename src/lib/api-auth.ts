import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export type Role = 'student' | 'university' | 'industry' | 'admin'

export interface SessionUser {
  id: string
  email: string
  name: string
  role: Role
  student?: { id: string } & Record<string, unknown>
  university?: { id: string } & Record<string, unknown>
  industryUser?: { id: string; companyId: string } & Record<string, unknown>
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null
  const u = session.user as { id: string; email: string; name: string; role: Role }
  // Fetch profile from DB to ensure it's fresh
  const user = await db.user.findUnique({
    where: { id: u.id },
    include: {
      student: true,
      university: true,
      industryUser: true,
    },
  })
  if (!user) return null
  return {
    id: user.id,
    email: user.email,
    name: user.fullName,
    role: user.role as Role,
    student: user.student ?? undefined,
    university: user.university ?? undefined,
    industryUser: user.industryUser ?? undefined,
  }
}

export function forbidden(msg = 'Forbidden') {
  return NextResponse.json({ error: msg }, { status: 403 })
}

export function unauthorized(msg = 'Unauthorized') {
  return NextResponse.json({ error: msg }, { status: 401 })
}

export async function requireRole(...roles: Role[]): Promise<{ user: SessionUser } | { error: NextResponse }> {
  const user = await getSessionUser()
  if (!user) return { error: unauthorized() }
  if (!roles.includes(user.role)) return { error: forbidden(`Requires role: ${roles.join(' or ')}`) }
  return { user }
}

export async function requireStudent() {
  const r = await requireRole('student')
  if ('error' in r) return r
  if (!r.user.student) return { error: forbidden('Student profile not found') }
  return r
}

export async function requireUniversity() {
  const r = await requireRole('university')
  if ('error' in r) return r
  if (!r.user.university) return { error: forbidden('University profile not found') }
  return r
}

export async function requireIndustry() {
  const r = await requireRole('industry')
  if ('error' in r) return r
  if (!r.user.industryUser) return { error: forbidden('Industry profile not found') }
  return r
}

export async function requireAdmin() {
  return requireRole('admin')
}
