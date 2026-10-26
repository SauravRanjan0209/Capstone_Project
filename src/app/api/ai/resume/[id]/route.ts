import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { analyzeResume } from '@/lib/ai/modules'

// POST /api/ai/resume/[id]/reanalyze — re-run AI analysis on a stored resume
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  const resume = await db.resume.findUnique({ where: { id } })
  if (!resume) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (user.role === 'student' && resume.studentId !== user.student?.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (!resume.extractedText) {
    return NextResponse.json({ error: 'No extracted text available' }, { status: 400 })
  }
  const analysis = await analyzeResume(resume.extractedText)
  const updated = await db.resume.update({
    where: { id },
    data: { analysisStatus: 'completed', analysisResult: JSON.stringify(analysis) },
  })
  return NextResponse.json({ resume: updated, analysis })
}
