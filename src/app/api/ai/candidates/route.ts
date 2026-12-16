import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { matchCandidates, type CandidateMatchItem } from '@/lib/ai/modules'

// POST /api/ai/candidates?opportunityId=... — AI rank candidates for an opportunity
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'industry' || !user.industryUser) {
    return NextResponse.json({ error: 'Industry role required' }, { status: 403 })
  }
  const url = new URL(req.url)
  const opportunityId = url.searchParams.get('opportunityId')
  if (!opportunityId) return NextResponse.json({ error: 'opportunityId query required' }, { status: 400 })

  const opp = await db.opportunity.findUnique({
    where: { id: opportunityId },
    include: {
      opportunitySkills: { include: { skill: true } },
      company: true,
    },
  })
  if (!opp) return NextResponse.json({ error: 'Opportunity not found' }, { status: 404 })
  if (opp.companyId !== user.industryUser.companyId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Find candidates who applied OR who have at least one matching skill
  const applicants = await db.application.findMany({
    where: { opportunityId },
    include: {
      student: {
        include: {
          skills: { include: { skill: true } },
          university: true,
          department: true,
        },
      },
    },
    take: 50,
  })

  let candidates
  if (applicants.length === 0) {
    // Fall back: find students with at least one of the required skills
    const skillNames = opp.opportunitySkills.map((s) => s.skill.skillName)
    candidates = await db.student.findMany({
      where: {
        skills: { some: { skill: { skillName: { in: skillNames } } } },
      },
      include: {
        skills: { include: { skill: true } },
        university: true,
        department: true,
      },
      take: 30,
    })
  } else {
    candidates = applicants.map((a) => a.student)
  }

  if (candidates.length === 0) {
    return NextResponse.json({ matches: [], message: 'No candidates found.' })
  }

  const matches: CandidateMatchItem[] = await matchCandidates(
    {
      title: opp.title,
      type: opp.opportunityType,
      description: opp.description,
      requiredSkills: opp.opportunitySkills.map((s) => ({
        name: s.skill.skillName,
        importance: s.importance,
        weight: s.weight,
      })),
      minimumCgpa: opp.minimumCgpa,
    },
    candidates.map((s) => ({
      id: s.id,
      degree: s.degree,
      cgpa: s.cgpa,
      graduationYear: s.graduationYear,
      skills: s.skills.map((sk) => ({ name: sk.skill.skillName, proficiency: sk.proficiency })),
    }))
  )

  // Persist match scores on applications (where applicable)
  for (const m of matches) {
    await db.application.updateMany({
      where: { opportunityId, studentId: m.student_id },
      data: {
        matchScore: m.match_score,
        matchExplanation: JSON.stringify({
          fit_reasons: m.fit_reasons,
          risk_factors: m.risk_factors,
          shortlist_recommendation: m.shortlist_recommendation,
        }),
      },
    })
  }

  const enriched = matches.map((m) => {
    const s = candidates.find((c) => c.id === m.student_id)
    return {
      ...m,
      student: s
        ? {
            id: s.id,
            degree: s.degree,
            cgpa: s.cgpa,
            graduationYear: s.graduationYear,
            bio: s.bio,
            university: s.university?.name,
            skills: s.skills.map((sk) => ({ name: sk.skill.skillName, proficiency: sk.proficiency })),
          }
        : null,
    }
  })

  return NextResponse.json({ matches: enriched })
}
