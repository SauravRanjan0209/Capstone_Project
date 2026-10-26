import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// GET /api/students/[id] — full student profile
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params

  const student = await db.student.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, fullName: true } },
      university: true,
      department: true,
      skills: { include: { skill: true } },
      assessments: { include: { skill: true }, orderBy: { assessedAt: 'desc' }, take: 20 },
      resumes: { orderBy: { uploadedAt: 'desc' }, take: 5 },
      applications: {
        include: { opportunity: { include: { company: true } } },
        orderBy: { appliedAt: 'desc' },
      },
      recommendations: {
        include: { opportunity: { include: { company: true, opportunitySkills: { include: { skill: true } } } } },
        orderBy: { generatedAt: 'desc' },
      },
      placements: { include: { company: true, opportunity: true } },
    },
  })
  if (!student) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (user.role === 'student' && user.student?.id !== id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (user.role === 'university' && student.universityId !== user.university?.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return NextResponse.json({ student })
}

// PATCH /api/students/[id]
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  if (user.role !== 'student' || user.student?.id !== id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const body = await req.json()
  const allowed = ['degree', 'graduationYear', 'cgpa', 'bio', 'phone', 'location', 'enrollmentNumber']
  const data: Record<string, unknown> = {}
  for (const k of allowed) {
    if (body[k] !== undefined) data[k] = body[k]
  }
  const updated = await db.student.update({ where: { id }, data })
  return NextResponse.json({ student: updated })
}
