import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { invalidateRecommendations } from '@/lib/ai/modules'
import { sanitizeString } from '@/server/utils'

// GET /api/students/[id]/skills — list a student's skills
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  const skills = await db.studentSkill.findMany({
    where: { studentId: id },
    include: { skill: true },
    orderBy: { skill: { skillName: 'asc' } },
  })
  return NextResponse.json({ skills })
}

// POST /api/students/[id]/skills — add or update a student skill
// Item #5: deduplicate by skill name; invalidate AI recommendations on change.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  const student = await db.student.findUnique({ where: { id } })
  if (!student) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const canEdit =
    (user.role === 'student' && user.student?.id === id) ||
    user.role === 'university' ||
    user.role === 'admin'
  if (!canEdit) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const skillName = sanitizeString(body?.skillName || '', 100)
  if (!skillName) return NextResponse.json({ error: 'skillName required' }, { status: 400 })
  const proficiency = ['beginner', 'intermediate', 'advanced', 'expert'].includes(body?.proficiency)
    ? body.proficiency : 'beginner'

  // Upsert skill in dictionary (deduplication at the dictionary level)
  const skill = await db.skill.upsert({
    where: { skillName },
    update: {},
    create: { skillName, category: body.category || 'Other' },
  })

  // Dedup at student-skill level: upsert by (studentId, skillId)
  const existing = await db.studentSkill.findUnique({
    where: { studentId_skillId: { studentId: id, skillId: skill.id } },
  })
  let result
  if (existing) {
    result = await db.studentSkill.update({
      where: { id: existing.id },
      data: {
        proficiency,
        confidenceScore: body.confidenceScore ?? existing.confidenceScore,
        source: body.source || existing.source,
        verified: body.verified ?? existing.verified,
      },
    })
  } else {
    result = await db.studentSkill.create({
      data: {
        studentId: id,
        skillId: skill.id,
        proficiency,
        confidenceScore: body.confidenceScore,
        source: body.source || 'manual',
        verified: body.verified ?? false,
      },
    })
  }

  // Invalidate cached AI recommendations since the skill profile changed
  await invalidateRecommendations(id)

  return NextResponse.json({ studentSkill: result })
}

// DELETE /api/students/[id]/skills?skillId=... — remove a skill (item #5)
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  const url = new URL(req.url)
  const skillId = url.searchParams.get('skillId')
  if (!skillId) return NextResponse.json({ error: 'skillId query required' }, { status: 400 })
  const canEdit =
    (user.role === 'student' && user.student?.id === id) ||
    user.role === 'university' ||
    user.role === 'admin'
  if (!canEdit) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  await db.studentSkill.deleteMany({ where: { studentId: id, skillId } })
  // Invalidate cached AI recommendations since the skill profile changed
  await invalidateRecommendations(id)
  return NextResponse.json({ ok: true })
}
