import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { recommendInternships, type RecommendationItem } from '@/lib/ai/modules'

// POST /api/ai/recommend — generate fresh recommendations for the student
export async function POST() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'student' || !user.student) {
    return NextResponse.json({ error: 'Student role required' }, { status: 403 })
  }
  const student = await db.student.findUnique({
    where: { id: user.student.id },
    include: { skills: { include: { skill: true } } },
  })
  if (!student) return NextResponse.json({ error: 'Student not found' }, { status: 404 })

  // Get all published opportunities the student hasn't applied to yet
  const appliedIds = (await db.application.findMany({
    where: { studentId: student.id },
    select: { opportunityId: true },
  })).map((a) => a.opportunityId)

  const opportunities = await db.opportunity.findMany({
    where: {
      status: 'published',
      id: { notIn: appliedIds },
    },
    include: {
      opportunitySkills: { include: { skill: true } },
      company: true,
    },
    take: 25,
    orderBy: { createdAt: 'desc' },
  })

  if (opportunities.length === 0) {
    return NextResponse.json({ recommendations: [], message: 'No new opportunities to recommend.' })
  }

  const recs: RecommendationItem[] = await recommendInternships(
    {
      degree: student.degree,
      cgpa: student.cgpa,
      graduationYear: student.graduationYear,
      skills: student.skills.map((s) => ({ name: s.skill.skillName, proficiency: s.proficiency })),
    },
    opportunities.map((o) => ({
      id: o.id,
      title: o.title,
      type: o.opportunityType,
      description: o.description,
      requiredSkills: o.opportunitySkills.map((s) => ({ name: s.skill.skillName, importance: s.importance })),
      minimumCgpa: o.minimumCgpa,
      location: o.location,
      workMode: o.workMode,
    }))
  )

  // Delete existing recommendations and persist new ones
  await db.recommendation.deleteMany({ where: { studentId: student.id } })
  const saved = []
  for (const r of recs) {
    const opp = opportunities.find((o) => o.id === r.opportunity_id)
    if (!opp) continue
    const rec = await db.recommendation.create({
      data: {
        studentId: student.id,
        opportunityId: r.opportunity_id,
        matchScore: r.match_score,
        explanation: JSON.stringify({
          reasons: r.reasons,
          strengths: r.strengths,
          concerns: r.concerns,
        }),
      },
    })
    saved.push({ ...rec, opportunity: opp })
  }
  return NextResponse.json({ recommendations: saved })
}

// GET /api/ai/recommend — fetch the student's stored recommendations
export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'student' || !user.student) {
    return NextResponse.json({ error: 'Student role required' }, { status: 403 })
  }
  const recommendations = await db.recommendation.findMany({
    where: { studentId: user.student.id },
    include: {
      opportunity: {
        include: {
          company: true,
          opportunitySkills: { include: { skill: true } },
        },
      },
    },
    orderBy: { matchScore: 'desc' },
    take: 12,
  })
  return NextResponse.json({ recommendations })
}
