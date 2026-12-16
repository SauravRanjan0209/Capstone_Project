import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import {
  recommendInternships, weightedSkillMatch, type RecommendationItem,
} from '@/lib/ai/modules'

// POST /api/ai/recommend — generate fresh recommendations for the student.
// Uses actual student skills + actual opportunity required skills (item #8).
// Combines LLM qualitative reasoning with deterministic weighted match %.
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

  const studentSkills = student.skills.map((s) => ({
    name: s.skill.skillName,
    proficiency: s.proficiency,
  }))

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

  // Run LLM for qualitative reasoning
  const recs: RecommendationItem[] = await recommendInternships(
    {
      degree: student.degree,
      cgpa: student.cgpa,
      graduationYear: student.graduationYear,
      skills: studentSkills,
    },
    opportunities.map((o) => ({
      id: o.id,
      title: o.title,
      type: o.opportunityType,
      description: o.description,
      requiredSkills: o.opportunitySkills.map((s) => ({
        name: s.skill.skillName,
        importance: s.importance,
        weight: s.weight,
      })),
      minimumCgpa: o.minimumCgpa,
      location: o.location,
      workMode: o.workMode,
    }))
  )

  // Delete existing recommendations and persist new ones (with enhanced fields)
  await db.recommendation.deleteMany({ where: { studentId: student.id } })
  const saved = []
  for (const r of recs) {
    const opp = opportunities.find((o) => o.id === r.opportunity_id)
    if (!opp) continue
    // Compute deterministic weighted match % as a transparent supplement
    const weighted = weightedSkillMatch(studentSkills, {
      id: opp.id,
      requiredSkills: opp.opportunitySkills.map((s) => ({
        name: s.skill.skillName,
        importance: s.importance,
        weight: s.weight,
      })),
    })
    const rec = await db.recommendation.create({
      data: {
        studentId: student.id,
        opportunityId: r.opportunity_id,
        matchScore: r.match_score,
        explanation: JSON.stringify({
          reasons: r.reasons,
          strengths: r.strengths,
          concerns: r.concerns,
          // enhanced (MERN)
          matched_skills: r.matched_skills || weighted.matchedSkills,
          missing_skills: r.missing_skills || weighted.missingSkills,
          recommended_skills_to_learn: r.recommended_skills_to_learn || [],
          learning_paths: r.learning_paths || [],
          // deterministic transparent breakdown
          weighted_match_percentage: weighted.matchPercentage,
          weighted_matched_skills: weighted.matchedSkills,
          weighted_missing_skills: weighted.missingSkills,
          weighted_missing_preferred: weighted.missingPreferred,
        }),
      },
    })
    saved.push({
      ...rec,
      opportunity: opp,
      weightedMatchPercentage: weighted.matchPercentage,
      matchedSkills: r.matched_skills || weighted.matchedSkills,
      missingSkills: r.missing_skills || weighted.missingSkills,
      recommendedSkillsToLearn: r.recommended_skills_to_learn || [],
      learningPaths: r.learning_paths || [],
    })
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
  // Parse explanation JSON for the frontend
  const enriched = recommendations.map((r) => {
    let explanation: Record<string, unknown> = {}
    try { explanation = JSON.parse(r.explanation || '{}') } catch { /* ignore */ }
    return {
      ...r,
      explanation,
      matchedSkills: (explanation.matched_skills as string[]) || [],
      missingSkills: (explanation.missing_skills as string[]) || [],
      recommendedSkillsToLearn: (explanation.recommended_skills_to_learn as string[]) || [],
      learningPaths: (explanation.learning_paths as Array<{ skill: string; resources: string[]; estimated_weeks: number }>) || [],
      weightedMatchPercentage: explanation.weighted_match_percentage as number | undefined,
    }
  })
  return NextResponse.json({ recommendations: enriched })
}
