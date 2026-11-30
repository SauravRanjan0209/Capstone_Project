import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { unlink } from 'fs/promises'
import { invalidateRecommendations } from '@/lib/ai/modules'

// DELETE /api/resumes/[id] — delete a resume (and its file on disk)
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  const resume = await db.resume.findUnique({ where: { id } })
  if (!resume) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (user.role === 'student' && resume.studentId !== user.student?.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Remove file from disk if it exists
  if (resume.filePath) {
    try { await unlink(resume.filePath) } catch { /* file may already be gone */ }
  }

  // Remove skills that originated from this resume AND are not present in
  // another valid source (item #5: "deleted skills are no longer used in AI
  // recommendations unless present in another valid source such as the
  // uploaded resume").
  const resumeAnalysis = resume.analysisResult ? JSON.parse(resume.analysisResult) : null
  const resumeSkillNames: string[] = (resumeAnalysis?.technical_skills || resumeAnalysis?.skills || []).map((s: { name?: string }) => s?.name).filter(Boolean)
  if (resumeSkillNames.length > 0) {
    // Find skills added with source='resume' for this student
    const studentSkills = await db.studentSkill.findMany({
      where: { studentId: resume.studentId, source: 'resume' },
      include: { skill: true },
    })
    for (const ss of studentSkills) {
      // Only consider removing if the skill name matches what this resume added
      if (!resumeSkillNames.some((n) => n.toLowerCase() === ss.skill.skillName.toLowerCase())) continue
      // Check if any OTHER resume for this student still claims this skill
      const otherResumes = await db.resume.findMany({
        where: { studentId: resume.studentId, id: { not: resume.id } },
        select: { analysisResult: true },
      })
      const stillClaimedByOther = otherResumes.some((r) => {
        if (!r.analysisResult) return false
        try {
          const a = JSON.parse(r.analysisResult)
          const names: string[] = (a?.technical_skills || a?.skills || []).map((s: { name?: string }) => s?.name).filter(Boolean)
          return names.some((n) => n.toLowerCase() === ss.skill.skillName.toLowerCase())
        } catch { return false }
      })
      if (!stillClaimedByOther) {
        await db.studentSkill.delete({ where: { id: ss.id } })
      }
    }
  }

  await db.resume.delete({ where: { id: resume.id } })
  await invalidateRecommendations(resume.studentId)
  return NextResponse.json({ ok: true })
}
