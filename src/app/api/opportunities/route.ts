import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// GET /api/opportunities — public list of published opportunities
export async function GET(req: Request) {
  const user = await getSessionUser()
  const url = new URL(req.url)
  const type = url.searchParams.get('type') // internship | job
  const q = url.searchParams.get('q')
  const companyId = url.searchParams.get('companyId')
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '50', 10), 200)

  const opportunities = await db.opportunity.findMany({
    where: {
      status: 'published',
      ...(type ? { opportunityType: type } : {}),
      ...(q ? { title: { contains: q } } : {}),
      ...(companyId ? { companyId } : {}),
    },
    include: {
      company: true,
      opportunitySkills: { include: { skill: true } },
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })

  // For students, also attach "applied" status
  let appliedIds = new Set<string>()
  if (user?.student) {
    const apps = await db.application.findMany({
      where: { studentId: user.student.id },
      select: { opportunityId: true },
    })
    appliedIds = new Set(apps.map((a) => a.opportunityId))
  }

  return NextResponse.json({
    opportunities: opportunities.map((o) => ({ ...o, hasApplied: appliedIds.has(o.id) })),
  })
}

// POST /api/opportunities — industry creates a new opportunity
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'industry' || !user.industryUser) {
    return NextResponse.json({ error: 'Forbidden: industry role required' }, { status: 403 })
  }
  const body = await req.json()
  const {
    title, opportunityType, description, location, workMode,
    minimumCgpa, vacancies, stipend, salaryMin, salaryMax,
    applicationDeadline, status, skills,
  } = body || {}
  if (!title || !opportunityType) {
    return NextResponse.json({ error: 'title and opportunityType required' }, { status: 400 })
  }
  const opp = await db.opportunity.create({
    data: {
      companyId: user.industryUser.companyId,
      title,
      opportunityType,
      description,
      location,
      workMode: workMode || 'onsite',
      minimumCgpa: minimumCgpa ? Number(minimumCgpa) : null,
      vacancies: vacancies ? Number(vacancies) : 1,
      stipend: stipend ? Number(stipend) : null,
      salaryMin: salaryMin ? Number(salaryMin) : null,
      salaryMax: salaryMax ? Number(salaryMax) : null,
      applicationDeadline,
      status: status || 'published',
    },
  })
  // Attach required/preferred skills
  if (Array.isArray(skills)) {
    for (const s of skills) {
      if (!s?.name) continue
      const skill = await db.skill.upsert({
        where: { skillName: s.name },
        update: {},
        create: { skillName: s.name, category: s.category || 'Other' },
      })
      await db.opportunitySkill.create({
        data: {
          opportunityId: opp.id,
          skillId: skill.id,
          importance: s.importance || 'required',
          weight: s.weight ? Number(s.weight) : 1.0,
        },
      }).catch(() => null)
    }
  }
  const full = await db.opportunity.findUnique({
    where: { id: opp.id },
    include: { company: true, opportunitySkills: { include: { skill: true } } },
  })
  return NextResponse.json({ opportunity: full })
}
