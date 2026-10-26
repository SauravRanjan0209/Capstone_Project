import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireUniversity } from '@/lib/api-auth'

// GET /api/university/subjects
export async function GET() {
  const r = await requireUniversity()
  if ('error' in r) return r.error
  const { user } = r
  const subjects = await db.subject.findMany({
    where: { course: { department: { universityId: user.university!.id } } },
    include: {
      course: { include: { department: true } },
      subjectSkills: { include: { skill: true } },
    },
    orderBy: { subjectName: 'asc' },
  })
  return NextResponse.json({ subjects })
}

export async function POST(req: Request) {
  const r = await requireUniversity()
  if ('error' in r) return r.error
  const { user } = r
  const body = await req.json()
  const { courseId, subjectName, subjectCode, semester, syllabusText, learningOutcomes } = body || {}
  if (!courseId || !subjectName) {
    return NextResponse.json({ error: 'courseId and subjectName required' }, { status: 400 })
  }
  // Verify course belongs to this university
  const course = await db.course.findUnique({
    where: { id: courseId },
    include: { department: true },
  })
  if (!course || course.department.universityId !== user.university!.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const subject = await db.subject.create({
    data: {
      courseId,
      subjectName,
      subjectCode,
      semester: semester ? Number(semester) : null,
      syllabusText,
      learningOutcomes,
    },
  })
  return NextResponse.json({ subject })
}

// PATCH /api/university/subjects — update syllabus
export async function PATCH(req: Request) {
  const r = await requireUniversity()
  if ('error' in r) return r.error
  const { user } = r
  const body = await req.json()
  const { id, syllabusText, learningOutcomes, subjectName, subjectCode, semester } = body || {}
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const subject = await db.subject.findUnique({
    where: { id },
    include: { course: { include: { department: true } } },
  })
  if (!subject) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (subject.course.department.universityId !== user.university!.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const updated = await db.subject.update({
    where: { id },
    data: {
      ...(subjectName ? { subjectName } : {}),
      ...(subjectCode !== undefined ? { subjectCode } : {}),
      ...(semester !== undefined ? { semester: semester ? Number(semester) : null } : {}),
      ...(syllabusText !== undefined ? { syllabusText } : {}),
      ...(learningOutcomes !== undefined ? { learningOutcomes } : {}),
    },
  })
  return NextResponse.json({ subject: updated })
}
