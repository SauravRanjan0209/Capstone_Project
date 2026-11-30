import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// GET /api/opportunities/saved — list the current user's saved (bookmarked) opportunities
export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const saved = await db.savedOpportunity.findMany({
    where: { userId: user.id },
    include: {
      opportunity: {
        include: {
          company: true,
          opportunitySkills: { include: { skill: true } },
          _count: { select: { applications: true } },
        },
      },
    },
    orderBy: { savedAt: 'desc' },
  })
  return NextResponse.json({
    opportunities: saved.map((s) => s.opportunity),
    savedAt: saved.reduce<Record<string, string>>((acc, s) => {
      acc[s.opportunityId] = s.savedAt.toISOString()
      return acc
    }, {}),
  })
}
