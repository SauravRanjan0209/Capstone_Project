import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireUniversity } from '@/lib/api-auth'

// GET /api/university/courses
export async function GET() {
  const r = await requireUniversity()
  if ('error' in r) return r.error
  const { user } = r
  const courses = await db.course.findMany({
    where: { department: { universityId: user.university!.id } },
    include: { department: true, subjects: { include: { subjectSkills: { include: { skill: true } } } } },
    orderBy: { courseName: 'asc' },
  })
  return NextResponse.json({ courses })
}

export async function POST(req: Request) {
  const r = await requireUniversity()
  if ('error' in r) return r.error
  const { user } = r
  const body = await req.json()
  const { departmentId, courseName, courseCode, durationYears } = body || {}
  if (!departmentId || !courseName) {
    return NextResponse.json({ error: 'departmentId and courseName required' }, { status: 400 })
  }
  // Verify department belongs to this university
  const dept = await db.department.findUnique({ where: { id: departmentId } })
  if (!dept || dept.universityId !== user.university!.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const course = await db.course.create({
    data: {
      departmentId,
      courseName,
      courseCode,
      durationYears: durationYears ? Number(durationYears) : null,
    },
  })
  return NextResponse.json({ course })
}
