import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireUniversity } from '@/lib/api-auth'
import { mapSubjectToSkills } from '@/lib/ai/modules'

// POST /api/ai/mapping?subjectId=... — AI map a subject's syllabus to the central skill dictionary
export async function POST(req: Request) {
  const r = await requireUniversity()
  if ('error' in r) return r.error
  const url = new URL(req.url)
  const subjectId = url.searchParams.get('subjectId')
  if (!subjectId) return NextResponse.json({ error: 'subjectId query required' }, { status: 400 })

  const subject = await db.subject.findUnique({
    where: { id: subjectId },
    include: { course: { include: { department: true } } },
  })
  if (!subject) return NextResponse.json({ error: 'Subject not found' }, { status: 404 })
  if (subject.course.department.universityId !== r.user.university!.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const skills = await db.skill.findMany({ select: { skillName: true } })
  const candidateSkills = skills.map((s) => s.skillName)

  const result = await mapSubjectToSkills(
    subject.subjectName,
    `${subject.syllabusText || ''}\n\nLearning Outcomes:\n${subject.learningOutcomes || ''}`,
    candidateSkills
  )

  // Persist mappings
  for (const m of result.matched_skills) {
    const skill = await db.skill.findUnique({ where: { skillName: m.skill_name } })
    if (!skill) continue
    await db.subjectSkill.upsert({
      where: { subjectId_skillId: { subjectId, skillId: skill.id } },
      update: { coverageLevel: m.coverage_level, mappingScore: m.mapping_score },
      create: { subjectId, skillId: skill.id, coverageLevel: m.coverage_level, mappingScore: m.mapping_score },
    })
  }

  return NextResponse.json({ mapping: result })
}
