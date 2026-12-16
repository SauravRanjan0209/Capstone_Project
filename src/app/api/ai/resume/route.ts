import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { analyzeResume, invalidateRecommendations } from '@/lib/ai/modules'
import { isLlmAvailable } from '@/lib/ai/llm'
import { callResumeModel, type ResumeModelResult } from '@/lib/ai/resume-model-client'
import { analyzeResumeBuiltin } from '@/lib/ai/builtin-analyzer'
import { sanitizeString } from '@/server/utils'

// POST /api/ai/resume — paste-text resume analysis
// Combines the custom-trained Python ML model (role/level/skills extraction)
// with the LLM-based deep analysis (improvement suggestions, missing skills,
// resume score). Both results are returned in the response.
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

  // Fetch existing skills for the LLM prompt
  const existingSkills = await db.studentSkill.findMany({
    where: { studentId: user.student.id },
    include: { skill: true },
  })
  const existingSkillNames = existingSkills.map((s) => s.skill.skillName)

  // ── 1. Call the custom Python ML model (fast, ~50ms) ──────────────────
  const modelResult = await callResumeModel(text)
  const modelData: ResumeModelResult | null = modelResult.ok ? modelResult.data! : null
  if (!modelResult.ok) {
    console.warn('[ai/resume] Python model unavailable:', modelResult.error)
  }

  // ── 2. Call the LLM for deep analysis (if configured) ────────────────
  // Use the model's predicted_role as the target role if none was provided.
  const effectiveTargetRole = targetRole || modelData?.predicted_role || undefined
  let analysis
  let llmAvailable = await isLlmAvailable()
  try {
    if (!llmAvailable) {
      throw new Error('LLM not configured')
    }
    analysis = await analyzeResume(text, {
      targetRole: effectiveTargetRole,
      existingSkills: existingSkillNames,
    })
  } catch (e) {
    if (llmAvailable) {
      console.warn('[ai/resume] LLM analysis failed, falling back:', e instanceof Error ? e.message : e)
    }
    llmAvailable = false
    // If the LLM fails but the Python model succeeded, return the model's output alone
    if (modelData) {
      const fallbackAnalysis = {
        skills: modelData.skills.map((name) => ({ name, proficiency: 'intermediate' as const, evidence: 'Extracted by custom ML model' })),
        technical_skills: modelData.skills.map((name) => ({ name, proficiency: 'intermediate' as const, evidence: 'Extracted by custom ML model' })),
        soft_skills: [],
        summary: `Predicted role: ${modelData.predicted_role} (${(modelData.role_confidence * 100).toFixed(0)}% confidence). Predicted level: ${modelData.predicted_level} (${(modelData.level_confidence * 100).toFixed(0)}% confidence). Estimated ${modelData.years_experience} years of experience. LLM deep analysis was unavailable — showing custom ML model output only.`,
        experience_years: modelData.years_experience,
        education: modelData.education,
        work_experience: [],
        projects: [],
        certifications: [],
        keywords: [],
        highlights: [],
        recommended_roles: modelData.role_top3.map(([r]) => r),
        missing_skills: [],
        resume_score: Math.min(100, Math.round(modelData.role_confidence * 100 + modelData.skills.length * 2)),
        improvement_suggestions: [
          'LLM deep analysis was unavailable. To get improvement suggestions, missing skills, and a detailed resume score, configure the Z.ai SDK by creating a .z-ai-config file (see .z-ai-config.example).',
        ],
      }
      const resume = await db.resume.create({
        data: {
          studentId: user.student.id,
          fileName: body?.fileName || `paste-${Date.now()}.txt`,
          fileType: 'text/plain',
          fileExtension: 'txt',
          fileSize: text.length,
          filePath: null,
          extractedText: text,
          analysisStatus: 'completed',
          analysisResult: JSON.stringify({ ...fallbackAnalysis, model_prediction: modelData }),
          isActive: true,
        },
      })
      return NextResponse.json({
        ok: true,
        resume,
        analysis: fallbackAnalysis,
        modelPrediction: modelData,
        modelAvailable: true,
        llmAvailable: false,
      })
    }
    // Neither LLM nor Python model available — use built-in JS fallback analyzer
    console.warn('[ai/resume] Both LLM and Python model unavailable. Using built-in JS fallback analyzer.')
    const effectiveRole = targetRole || undefined
    analysis = analyzeResumeBuiltin(text, effectiveRole)
  }

  // ── 3. Merge: prefer LLM skills, but include model's skills as a supplement ──
  // Enrich the analysis with the Python model's structured output
  const mergedAnalysis = {
    ...analysis,
    // Model's contribution
    model_prediction: modelData ? {
      predicted_role: modelData.predicted_role,
      role_confidence: modelData.role_confidence,
      role_top3: modelData.role_top3,
      predicted_level: modelData.predicted_level,
      level_confidence: modelData.level_confidence,
      years_experience: modelData.years_experience,
      model_extracted_skills: modelData.skills,
      contact: modelData.contact,
    } : null,
    // If LLM didn't return skills, use the model's
    skills: (analysis.skills?.length || 0) > 0 ? analysis.skills : (modelData?.skills || []).map((name) => ({ name, proficiency: 'intermediate' as const, evidence: 'Extracted by custom ML model' })),
    technical_skills: (analysis.technical_skills?.length || 0) > 0 ? analysis.technical_skills : (modelData?.skills || []).map((name) => ({ name, proficiency: 'intermediate' as const, evidence: 'Extracted by custom ML model' })),
  }

  // ── 4. Persist the resume record ──────────────────────────────────────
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
      analysisResult: JSON.stringify(mergedAnalysis),
      isActive: true,
    },
  })

  // ── 5. Auto-add extracted skills to profile ───────────────────────────
  const addedSkills: string[] = []
  if (addSkillsToProfile) {
    const skillsToAdd = (mergedAnalysis.technical_skills?.length || 0) > 0
      ? mergedAnalysis.technical_skills
      : mergedAnalysis.skills
    for (const s of skillsToAdd || []) {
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

  return NextResponse.json({
    ok: true,
    resume,
    analysis: mergedAnalysis,
    modelPrediction: modelData,
    modelAvailable: !!modelData,
    llmAvailable,
    addedSkills,
  })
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
