import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { careerAssistantAnswer } from '@/lib/ai/modules'

// POST /api/ai/assistant — natural-language career Q&A
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const { question } = body || {}
  if (!question || typeof question !== 'string') {
    return NextResponse.json({ error: 'question required' }, { status: 400 })
  }

  let studentContext
  if (user.role === 'student' && user.student) {
    const student = await db.student.findUnique({
      where: { id: user.student.id },
      include: { skills: { include: { skill: true } } },
    })
    if (student) {
      studentContext = {
        degree: student.degree,
        cgpa: student.cgpa,
        skills: student.skills.map((s) => ({ name: s.skill.skillName, proficiency: s.proficiency })),
      }
    }
  }

  const answer = await careerAssistantAnswer(question, studentContext)
  return NextResponse.json({ answer })
}
