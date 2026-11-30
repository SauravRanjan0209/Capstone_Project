import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { analyzeResume, invalidateRecommendations } from '@/lib/ai/modules'
import { sanitizeString } from '@/server/utils'

// GET /api/resumes — list current student's resumes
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

// POST /api/resumes — paste resume text directly (also runs enhanced AI analysis)
// body: { text: string, targetRole?: string, addSkillsToProfile?: boolean, fileName?: string }
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'student' || !user.student) {
    return NextResponse.json({ error: 'Student role required' }, { status: 403 })
  }
  const body = await req.json().catch(() => ({}))
  const text = sanitizeString(body?.text || '', 16000)
  if (!text || text.trim().length < 20) {
    return NextResponse.json({ error: 'Resume text too short' }, { status: 400 })
  }
  const targetRole = sanitizeString(body?.targetRole || '', 200)
  const addSkillsToProfile = body?.addSkillsToProfile !== false

  // Fetch existing skills for the AI prompt
  const existingSkills = await db.studentSkill.findMany({
    where: { studentId: user.student.id },
    include: { skill: true },
  })
  const existingSkillNames = existingSkills.map((s) => s.skill.skillName)

  const analysis = await analyzeResume(text, {
    targetRole: targetRole || undefined,
    existingSkills: existingSkillNames,
  })

  const fileName = body?.fileName || `paste-${Date.now()}.txt`
  const resume = await db.resume.create({
    data: {
      studentId: user.student.id,
      fileName,
      fileType: 'text/plain',
      fileExtension: 'txt',
      fileSize: text.length,
      filePath: null,
      extractedText: text,
      analysisStatus: 'completed',
      analysisResult: JSON.stringify(analysis),
      isActive: true,
    },
  })

  const addedSkills: string[] = []
  if (addSkillsToProfile) {
    for (const s of analysis.technical_skills || []) {
      if (!s?.name) continue
      const skillName = sanitizeString(s.name, 100)
      const skill = await db.skill.upsert({
        where: { skillName },
        update: {},
        create: { skillName, category: 'Other' },
      })
      const existing = await db.studentSkill.findUnique({
        where: { studentId_skillId: { studentId: user.student.id, skillId: skill.id } },
      })
      if (!existing) {
        await db.studentSkill.create({
          data: {
            studentId: user.student.id,
            skillId: skill.id,
            proficiency: s.proficiency || 'intermediate',
            source: 'resume',
          },
        })
        addedSkills.push(skillName)
      }
    }
    await invalidateRecommendations(user.student.id)
  }

  return NextResponse.json({ ok: true, resume, analysis, addedSkills })
}
