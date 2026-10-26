import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireIndustry } from '@/lib/api-auth'

// GET /api/industry/opportunities — own company's opportunities
export async function GET() {
  const r = await requireIndustry()
  if ('error' in r) return r.error
  const { user } = r
  const opportunities = await db.opportunity.findMany({
    where: { companyId: user.industryUser!.companyId },
    include: {
      opportunitySkills: { include: { skill: true } },
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ opportunities })
}
