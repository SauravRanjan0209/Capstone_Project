import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { analyzeResume } from '@/lib/ai/modules'

// POST /api/ai/resume — analyze resume text (student uploads resume text directly)
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'student' || !user.student) {
    return NextResponse.json({ error: 'Student role required' }, { status: 403 })
  }
  const body = await req.json()
  const { text } = body || {}
  if (!text || typeof text !== 'string') {
    return NextResponse.json({ error: 'text required' }, { status: 400 })
  }
  if (text.trim().length < 20) {
    return NextResponse.json({ error: 'Resume text too short' }, { status: 400 })
  }
  const result = await analyzeResume(text)

  // Persist the resume record
  const resume = await db.resume.create({
    data: {
      studentId: user.student.id,
      fileName: `paste-${Date.now()}.txt`,
      fileType: 'text/plain',
      fileSize: text.length,
      extractedText: text.slice(0, 16000),
      analysisStatus: 'completed',
      analysisResult: JSON.stringify(result),
    },
  })

  // Auto-add extracted skills to student's skill profile
  for (const s of result.skills || []) {
    const skill = await db.skill.upsert({
      where: { skillName: s.name },
      update: {},
      create: { skillName: s.name, category: 'Other' },
    })
    await db.studentSkill.upsert({
      where: { studentId_skillId: { studentId: user.student.id, skillId: skill.id } },
      update: {
        proficiency: s.proficiency,
        source: 'resume',
      },
      create: {
        studentId: user.student.id,
        skillId: skill.id,
        proficiency: s.proficiency,
        source: 'resume',
      },
    })
  }

  return NextResponse.json({ resume, analysis: result })
}

// GET /api/ai/resume — list student's analyzed resumes
export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'student' || !user.student) {
    return NextResponse.json({ error: 'Student role required' }, { status: 403 })
  }
  const resumes = await db.resume.findMany({
    where: { studentId: user.student.id },
    orderBy: { uploadedAt: 'desc' },
  })
  return NextResponse.json({ resumes })
}
