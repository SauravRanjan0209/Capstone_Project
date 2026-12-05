import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { analyzeResume, invalidateRecommendations } from '@/lib/ai/modules'
import { callResumeModel, type ResumeModelResult } from '@/lib/ai/resume-model-client'
import { extractTextFromFile } from '@/server/services/resume-extractor'
import { validateResumeFile, sanitizeString } from '@/server/utils'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

// POST /api/resumes/upload — multipart/form-data with `file` field
// Optional form fields: targetRole (string), addSkillsToProfile (boolean)
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'student' || !user.student) {
    return NextResponse.json({ error: 'Student role required' }, { status: 403 })
  }

  const contentType = req.headers.get('content-type') || ''
  if (!contentType.includes('multipart/form-data')) {
    return NextResponse.json({ error: 'Expected multipart/form-data' }, { status: 400 })
  }

  try {
    const form = await req.formData()
    const file = form.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }
    const validation = validateResumeFile(file)
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    const targetRole = sanitizeString(form.get('targetRole') as string || '', 200)
    const addSkillsToProfile = (form.get('addSkillsToProfile') as string) !== 'false' // default true

    // Read file buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Extract text
    let extraction
    try {
      extraction = await extractTextFromFile(buffer, validation.ext)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Extraction failed'
      return NextResponse.json({ error: `Could not extract text: ${msg}` }, { status: 422 })
    }

    if (!extraction.text || extraction.text.trim().length < 20) {
      return NextResponse.json({
        error: 'Could not extract enough text from the file. If it is a scanned PDF, please upload a text-based PDF or a DOCX.',
        warnings: extraction.warnings,
      }, { status: 422 })
    }

    // Persist file to disk (secure storage — outside public/)
    const uploadsDir = path.join(process.cwd(), 'uploads', 'resumes', user.student.id)
    await mkdir(uploadsDir, { recursive: true })
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const storedName = `${Date.now()}-${safeName}`
    const filePath = path.join(uploadsDir, storedName)
    await writeFile(filePath, buffer)

    // Fetch student's existing skills for the AI prompt
    const existingSkills = await db.studentSkill.findMany({
      where: { studentId: user.student.id },
      include: { skill: true },
    })
    const existingSkillNames = existingSkills.map((s) => s.skill.skillName)

    // ── 1. Call the custom Python ML model (fast, ~50ms) ──────────────────
    const modelResult = await callResumeModel(extraction.text)
    const modelData: ResumeModelResult | null = modelResult.ok ? modelResult.data! : null
    if (!modelResult.ok) {
      console.warn('[resumes/upload] Python model unavailable:', modelResult.error)
    }

    // ── 2. Call the LLM for deep analysis (slow, ~5-10s) ──────────────────
    // Use the model's predicted_role as the target role if none was provided.
    const effectiveTargetRole = targetRole || modelData?.predicted_role || undefined
    const analysis = await analyzeResume(extraction.text, {
      targetRole: effectiveTargetRole,
      existingSkills: existingSkillNames,
    })

    // ── 3. Merge: enrich analysis with model's structured output ──────────
    const mergedAnalysis = {
      ...analysis,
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

    // Persist resume record
    const resume = await db.resume.create({
      data: {
        studentId: user.student.id,
        fileName: file.name,
        fileType: file.type || `application/${validation.ext}`,
        fileExtension: validation.ext,
        fileSize: file.size,
        filePath,
        extractedText: extraction.text.slice(0, 16000),
        analysisStatus: 'completed',
        analysisResult: JSON.stringify(mergedAnalysis),
        isActive: true,
      },
    })

    // Optionally add extracted technical skills to profile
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
      // Invalidate cached recommendations since skills changed
      await invalidateRecommendations(user.student.id)
    }

    return NextResponse.json({
      ok: true,
      resume: {
        id: resume.id,
        fileName: resume.fileName,
        fileExtension: resume.fileExtension,
        fileSize: resume.fileSize,
        uploadedAt: resume.uploadedAt,
        analysisStatus: resume.analysisStatus,
      },
      analysis: mergedAnalysis,
      modelPrediction: modelData,
      modelAvailable: !!modelData,
      addedSkills,
      warnings: extraction.warnings,
    })
  } catch (e) {
    console.error('[resumes/upload] error', e)
    const msg = e instanceof Error ? e.message : 'Upload failed'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
