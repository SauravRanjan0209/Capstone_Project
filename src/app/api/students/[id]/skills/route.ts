import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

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
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  // Student can edit own skills; university/admin can also edit
  const student = await db.student.findUnique({ where: { id } })
  if (!student) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const canEdit =
    (user.role === 'student' && user.student?.id === id) ||
    user.role === 'university' ||
    user.role === 'admin'
  if (!canEdit) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { skillName, proficiency, confidenceScore, source, verified } = body || {}
  if (!skillName) return NextResponse.json({ error: 'skillName required' }, { status: 400 })

  const skill = await db.skill.upsert({
    where: { skillName },
    update: {},
    create: { skillName, category: body.category || 'Other' },
  })

  const existing = await db.studentSkill.findUnique({
    where: { studentId_skillId: { studentId: id, skillId: skill.id } },
  })
  if (existing) {
    const updated = await db.studentSkill.update({
      where: { id: existing.id },
      data: {
        proficiency: proficiency || existing.proficiency,
        confidenceScore: confidenceScore ?? existing.confidenceScore,
        source: source || existing.source,
        verified: verified ?? existing.verified,
      },
    })
    return NextResponse.json({ studentSkill: updated })
  }
  const created = await db.studentSkill.create({
    data: {
      studentId: id,
      skillId: skill.id,
      proficiency: proficiency || 'beginner',
      confidenceScore,
      source: source || 'manual',
      verified: verified ?? false,
    },
  })
  return NextResponse.json({ studentSkill: created })
}

// DELETE /api/students/[id]/skills?skillId=...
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
  return NextResponse.json({ ok: true })
}
