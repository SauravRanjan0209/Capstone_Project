import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ user: null }, { status: 200 })
  }
  const u = session.user as { id: string; email: string; name: string; role: string }
  // Fetch richer profile from DB
  const user = await db.user.findUnique({
    where: { id: u.id },
    include: {
      student: {
        include: {
          university: true,
          department: true,
          skills: { include: { skill: true } },
          resumes: { where: { isActive: true }, orderBy: { uploadedAt: 'desc' }, take: 5 },
          _count: { select: { applications: true, recommendations: true, placements: true } },
        },
      },
      university: { include: { _count: { select: { departments: true, students: true } } } },
      industryUser: { include: { company: { include: { _count: { select: { opportunities: true, industryUsers: true } } } } } },
      savedOpportunities: { select: { opportunityId: true } },
    },
  })

  if (!user) return NextResponse.json({ user: null }, { status: 200 })

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.fullName,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      student: user.student,
      university: user.university,
      industryUser: user.industryUser,
      savedOpportunityIds: user.savedOpportunities.map((s) => s.opportunityId),
    },
  })
}
