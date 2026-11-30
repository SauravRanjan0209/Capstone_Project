import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { weightedSkillMatch } from '@/lib/ai/modules'

// GET /api/opportunities — public list of published opportunities
// Supports filters (item #7): q (role/title), type, location, company, skills, experience
export async function GET(req: Request) {
  const user = await getSessionUser()
  const url = new URL(req.url)
  const type = url.searchParams.get('type')         // internship | job | training
  const q = url.searchParams.get('q')               // search title/description
  const location = url.searchParams.get('location') // location substring
  const companyId = url.searchParams.get('companyId')
  const experience = url.searchParams.get('experience') // entry|junior|mid|senior
  const skillFilter = url.searchParams.get('skills') // comma-separated skill names
  const sort = url.searchParams.get('sort') || 'recent' // recent | match (student-only)
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '50', 10), 200)

  // Build where clause
  const where: Record<string, unknown> = { status: 'published' }
  if (type) where.opportunityType = type
  if (q) where.title = { contains: q }
  if (companyId) where.companyId = companyId
  if (experience) where.experienceLevel = experience
  if (location) where.location = { contains: location }
  if (skillFilter) {
    const skillNames = skillFilter.split(',').map((s) => s.trim()).filter(Boolean)
    if (skillNames.length > 0) {
      where.opportunitySkills = {
        some: { skill: { skillName: { in: skillNames } } },
      }
    }
  }

  const opportunities = await db.opportunity.findMany({
    where,
    include: {
      company: true,
      opportunitySkills: { include: { skill: true } },
      _count: { select: { applications: true } },
    },
    orderBy: sort === 'match' ? { createdAt: 'desc' } : { createdAt: 'desc' },
    take: limit,
  })

  // For students: attach hasApplied, isSaved, and weighted match %
  let appliedIds = new Set<string>()
  let savedIds = new Set<string>()
  let studentSkills: Array<{ name: string; proficiency: string }> = []
  if (user?.student) {
    const [apps, saved, ss] = await Promise.all([
      db.application.findMany({ where: { studentId: user.student.id }, select: { opportunityId: true } }),
      db.savedOpportunity.findMany({ where: { userId: user.id }, select: { opportunityId: true } }),
      db.studentSkill.findMany({ where: { studentId: user.student.id }, include: { skill: true } }),
    ])
    appliedIds = new Set(apps.map((a) => a.opportunityId))
    savedIds = new Set(saved.map((s) => s.opportunityId))
    studentSkills = ss.map((s) => ({ name: s.skill.skillName, proficiency: s.proficiency }))
  }

  // Compute weighted match % for each opportunity if student is logged in
  const enriched = opportunities.map((o) => {
    const match = user?.student
      ? weightedSkillMatch(studentSkills, {
          id: o.id,
          requiredSkills: o.opportunitySkills.map((s) => ({
            name: s.skill.skillName,
            importance: s.importance,
            weight: s.weight,
          })),
        })
      : null
    return {
      ...o,
      hasApplied: appliedIds.has(o.id),
      isSaved: savedIds.has(o.id),
      matchPercentage: match?.matchPercentage ?? null,
      matchedSkills: match?.matchedSkills ?? [],
      missingSkills: match?.missingSkills ?? [],
    }
  })

  // Sort by match if requested
  if (sort === 'match' && user?.student) {
    enriched.sort((a, b) => (b.matchPercentage || 0) - (a.matchPercentage || 0))
  }

  return NextResponse.json({ opportunities: enriched })
}

// POST /api/opportunities — industry creates a new opportunity
// Enhanced (MERN): supports experienceLevel, externalApplyUrl, isSample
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
    experienceLevel, externalApplyUrl, isSample,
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
      experienceLevel: experienceLevel || 'entry',
      externalApplyUrl: externalApplyUrl || null,
      isSample: Boolean(isSample),
    },
  })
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
