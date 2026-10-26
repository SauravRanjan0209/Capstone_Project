import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// GET /api/applications — list (student sees own; industry sees own company's)
export async function GET(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const url = new URL(req.url)
  const status = url.searchParams.get('status')
  const opportunityId = url.searchParams.get('opportunityId')

  let where: Record<string, unknown> = {}
  if (user.role === 'student' && user.student) {
    where = { studentId: user.student.id }
  } else if (user.role === 'industry' && user.industryUser) {
    where = { opportunity: { companyId: user.industryUser.companyId } }
  } else if (user.role === 'admin') {
    where = {}
  } else {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (status) where.applicationStatus = status
  if (opportunityId) where.opportunityId = opportunityId

  const applications = await db.application.findMany({
    where,
    include: {
      student: { include: { university: true, department: true, skills: { include: { skill: true } } } },
      opportunity: { include: { company: true, opportunitySkills: { include: { skill: true } } } },
      resume: true,
    },
    orderBy: { appliedAt: 'desc' },
  })
  return NextResponse.json({ applications })
}

// POST /api/applications — student applies to an opportunity
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'student' || !user.student) {
    return NextResponse.json({ error: 'Forbidden: student role required' }, { status: 403 })
  }
  const body = await req.json()
  const { opportunityId, resumeId, coverNote } = body || {}
  if (!opportunityId) return NextResponse.json({ error: 'opportunityId required' }, { status: 400 })

  const opp = await db.opportunity.findUnique({ where: { id: opportunityId } })
  if (!opp || opp.status !== 'published') {
    return NextResponse.json({ error: 'Opportunity not available' }, { status: 400 })
  }
  const existing = await db.application.findUnique({
    where: { studentId_opportunityId: { studentId: user.student.id, opportunityId } },
  })
  if (existing) {
    return NextResponse.json({ error: 'Already applied', application: existing }, { status: 409 })
  }
  const application = await db.application.create({
    data: {
      studentId: user.student.id,
      opportunityId,
      resumeId: resumeId || null,
      coverNote,
      applicationStatus: 'applied',
    },
  })
  return NextResponse.json({ application })
}
