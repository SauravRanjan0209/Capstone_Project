import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { analyzeSkillGap } from '@/lib/ai/modules'

// POST /api/ai/skill-gap — analyze skill gap for a target role
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'student' || !user.student) {
    return NextResponse.json({ error: 'Student role required' }, { status: 403 })
  }
  const body = await req.json()
  const { targetRole } = body || {}
  if (!targetRole) return NextResponse.json({ error: 'targetRole required' }, { status: 400 })

  const student = await db.student.findUnique({
    where: { id: user.student.id },
    include: { skills: { include: { skill: true } } },
  })
  if (!student) return NextResponse.json({ error: 'Student not found' }, { status: 404 })

  const result = await analyzeSkillGap(
    student.skills.map((s) => ({ name: s.skill.skillName, proficiency: s.proficiency })),
    targetRole,
    student.degree || undefined,
    student.graduationYear || undefined
  )
  return NextResponse.json({ analysis: result })
}
