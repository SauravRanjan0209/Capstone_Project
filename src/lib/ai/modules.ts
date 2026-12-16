import { isLlmAvailable, llmJson, llmText } from './llm'
import { db } from '@/lib/db'
import {
  analyzeSkillGapFallback,
  careerAssistantFallback,
  mapSubjectToSkillsFallback,
  matchCandidatesFallback,
  predictSkillDemandFallback,
  recommendInternshipsFallback,
} from './builtin-fallbacks'

// ============================================================================
// 1. RESUME ANALYSIS (enhanced for MERN upgrade)
//    Extracts structured skills + summary from free-form resume text.
//    Supports optional target-role for missing-skills + resume-score.
// ============================================================================

export interface ResumeTechnicalSkill {
  name: string
  proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert'
  evidence: string
}
export interface ResumeSoftSkill {
  name: string
  proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert'
  evidence: string
}
export interface ResumeEducation {
  degree: string
  institution: string
  year: string
}
export interface ResumeExperience {
  role: string
  company: string
  duration: string
  description: string
}
export interface ResumeProject {
  name: string
  description: string
  technologies: string[]
}
export interface ResumeCertification {
  name: string
  issuer: string
  year: string
}

export interface ResumeAnalysisResult {
  // legacy (kept for back-compat)
  skills: ResumeTechnicalSkill[]
  summary: string
  experience_years: number
  education: ResumeEducation[]
  highlights: string[]
  recommended_roles: string[]
  // enhanced (MERN)
  technical_skills: ResumeTechnicalSkill[]
  soft_skills: ResumeSoftSkill[]
  work_experience: ResumeExperience[]
  projects: ResumeProject[]
  certifications: ResumeCertification[]
  keywords: string[]
  missing_skills: string[]
  resume_score: number
  improvement_suggestions: string[]
}

const RESUME_SYSTEM = `You are an expert technical recruiter and resume parser.
Given the plain-text content of a candidate's resume, extract structured information.
Respond with ONLY a valid JSON object, no markdown, no explanation.`

export async function analyzeResume(
  resumeText: string,
  options: { targetRole?: string; existingSkills?: string[] } = {}
): Promise<ResumeAnalysisResult> {
  const target = options.targetRole?.trim()
  const existing = options.existingSkills || []
  const targetSection = target
    ? `\nThe candidate is targeting the role: "${target}". Identify missing_skills (technical skills typically required for this role but absent from the resume). Compute resume_score (0-100) as a holistic assessment of the resume quality for this target role.`
    : '\nCompute resume_score (0-100) as a holistic assessment of the resume quality.'

  const userPrompt = `Analyze this resume text and respond with JSON of the shape:
{
  "technical_skills": [{ "name": "string", "proficiency": "beginner|intermediate|advanced|expert", "evidence": "short reason" }],
  "soft_skills": [{ "name": "string", "proficiency": "beginner|intermediate|advanced|expert", "evidence": "short reason" }],
  "summary": "2-3 sentence professional summary",
  "experience_years": number,
  "education": [{ "degree": "", "institution": "", "year": "" }],
  "work_experience": [{ "role": "", "company": "", "duration": "", "description": "" }],
  "projects": [{ "name": "", "description": "", "technologies": [""] }],
  "certifications": [{ "name": "", "issuer": "", "year": "" }],
  "keywords": ["string"],
  "highlights": ["string"],
  "recommended_roles": ["string"],
  "missing_skills": ["string"],
  "resume_score": 0-100,
  "improvement_suggestions": ["string"]
}

${targetSection}

The candidate's existing MySkills profile contains: ${existing.length > 0 ? existing.join(', ') : '(no existing skills)'}.
Provide at least 3 improvement_suggestions (concrete, actionable). missing_skills should list technical skills relevant to the target role (or to the recommended_roles if no target) that are NOT present in technical_skills.

Resume text:
"""
${resumeText.slice(0, 8000)}
"""
`
  const res = await llmJson<ResumeAnalysisResult>(RESUME_SYSTEM, userPrompt, { temperature: 0.2 })
  if (!res.ok || !res.data) {
    throw new Error(res.error || 'Resume analysis failed')
  }
  const data = res.data
  // Back-compat: ensure `skills` alias exists
  if (!data.skills && data.technical_skills) data.skills = data.technical_skills
  if (!data.technical_skills && data.skills) data.technical_skills = data.skills
  // Sanitize arrays
  data.missing_skills = Array.isArray(data.missing_skills) ? data.missing_skills : []
  data.improvement_suggestions = Array.isArray(data.improvement_suggestions) ? data.improvement_suggestions : []
  data.keywords = Array.isArray(data.keywords) ? data.keywords : []
  data.soft_skills = Array.isArray(data.soft_skills) ? data.soft_skills : []
  data.work_experience = Array.isArray(data.work_experience) ? data.work_experience : []
  data.projects = Array.isArray(data.projects) ? data.projects : []
  data.certifications = Array.isArray(data.certifications) ? data.certifications : []
  return data
}

// ============================================================================
// 2. AI SKILL MAPPING (curriculum -> industry skills)
//    Maps a subject's syllabus to a curated skill dictionary using semantic
//    understanding via the LLM.
// ============================================================================

export interface SkillMappingItem {
  skill_name: string
  coverage_level: 'basic' | 'intermediate' | 'advanced'
  mapping_score: number // 0-100
  rationale: string
}

export interface SkillMappingResult {
  matched_skills: SkillMappingItem[]
  missing_skills: string[]
  alignment_summary: string
}

const MAPPING_SYSTEM = `You are an academic-industry curriculum alignment expert.
Given a subject's syllabus + learning outcomes and a list of candidate industry skills,
decide which skills are covered by the subject and to what depth.
Respond with ONLY a valid JSON object.`

export async function mapSubjectToSkills(
  subjectName: string,
  syllabus: string,
  candidateSkills: string[]
): Promise<SkillMappingResult> {
  if (!(await isLlmAvailable())) {
    return mapSubjectToSkillsFallback(subjectName, syllabus, candidateSkills)
  }
  const userPrompt = `Subject: ${subjectName}

Syllabus & Outcomes:
"""
${syllabus.slice(0, 4000)}
"""

Candidate skills (dictionary):
${candidateSkills.join(', ')}

Respond with JSON:
{
  "matched_skills": [
    { "skill_name": "<must be from candidate list>", "coverage_level": "basic|intermediate|advanced", "mapping_score": 0-100, "rationale": "short reason" }
  ],
  "missing_skills": ["skills from candidate list that this subject does NOT cover"],
  "alignment_summary": "1 paragraph summary of how well the subject aligns with industry needs"
}
Only include matched_skills for skills that ARE genuinely covered. mapping_score reflects depth of coverage.`
  try {
    const res = await llmJson<SkillMappingResult>(MAPPING_SYSTEM, userPrompt, { temperature: 0.2 })
    if (res.ok && res.data) return res.data
  } catch (e) {
    console.warn('[mapSubjectToSkills] LLM failed, using built-in fallback:', e instanceof Error ? e.message : e)
  }
  return mapSubjectToSkillsFallback(subjectName, syllabus, candidateSkills)
}

// ============================================================================
// 3. SKILL GAP ANALYSIS
//    Compares a student's competencies against a target role's required skills.
// ============================================================================

export interface SkillGapResult {
  target_role: string
  overall_readiness: number // 0-100
  strengths: Array<{ skill: string; proficiency: string; note: string }>
  gaps: Array<{ skill: string; required_level: string; current_level: string; gap_severity: 'low' | 'medium' | 'high'; recommendation: string }>
  suggested_actions: string[]
  estimated_weeks_to_close: number
}

const GAP_SYSTEM = `You are a career mentor for university students.
Compare a student's current skills with the requirements of a target role.
Respond with ONLY a valid JSON object.`

export async function analyzeSkillGap(
  studentSkills: Array<{ name: string; proficiency: string }>,
  targetRole: string,
  studentDegree?: string,
  graduationYear?: number
): Promise<SkillGapResult> {
  if (!(await isLlmAvailable())) {
    return analyzeSkillGapFallback(studentSkills, targetRole)
  }
  const userPrompt = `Student profile:
- Degree: ${studentDegree || 'Not specified'}
- Graduation year: ${graduationYear ?? 'Not specified'}

Student's current skills:
${studentSkills.map((s) => `- ${s.name} (${s.proficiency})`).join('\n')}

Target role: ${targetRole}

Respond with JSON:
{
  "target_role": "${targetRole}",
  "overall_readiness": 0-100,
  "strengths": [{ "skill": "", "proficiency": "", "note": "" }],
  "gaps": [{ "skill": "", "required_level": "", "current_level": "", "gap_severity": "low|medium|high", "recommendation": "" }],
  "suggested_actions": ["concrete actions"],
  "estimated_weeks_to_close": number
}
Include only gaps for skills the student is missing or under-qualified in.`
  try {
    const res = await llmJson<SkillGapResult>(GAP_SYSTEM, userPrompt, { temperature: 0.3 })
    if (res.ok && res.data) return res.data
  } catch (e) {
    console.warn('[analyzeSkillGap] LLM failed, using built-in fallback:', e instanceof Error ? e.message : e)
  }
  return analyzeSkillGapFallback(studentSkills, targetRole)
}

// ============================================================================
// 4. INTERNSHIP RECOMMENDATION
//    Ranks eligible internships for a student and explains why.
//    Enhanced (MERN): returns matched_skills, missing_skills,
//    recommended_skills_to_learn, learning_paths.
// ============================================================================

export interface RecommendationItem {
  opportunity_id: string
  match_score: number // 0-100
  reasons: string[]
  strengths: string[]
  concerns: string[]
  // enhanced (MERN)
  matched_skills: string[]      // skills the student has that the job wants
  missing_skills: string[]      // skills the job wants that the student lacks
  recommended_skills_to_learn: string[]  // missing skills prioritised for this role
  learning_paths: Array<{ skill: string; resources: string[]; estimated_weeks: number }>
}

const REC_SYSTEM = `You are an intelligent internship and job recommender.
Match a student profile against a set of opportunities, ranking them by fit.
For each recommendation, identify the matched skills, missing skills, and a learning path.
Respond with ONLY a valid JSON array.`

export async function recommendInternships(
  student: {
    degree: string | null
    cgpa: number | null
    graduationYear: number | null
    skills: Array<{ name: string; proficiency: string }>
  },
  opportunities: Array<{
    id: string
    title: string
    type: string
    description: string | null
    requiredSkills: Array<{ name: string; importance: string; weight?: number }>
    minimumCgpa: number | null
    location: string | null
    workMode: string | null
  }>
): Promise<RecommendationItem[]> {
  if (opportunities.length === 0) return []
  if (!(await isLlmAvailable())) {
    return recommendInternshipsFallback(student, opportunities, weightedSkillMatch)
  }
  const userPrompt = `Student:
${JSON.stringify(student, null, 2)}

Opportunities:
${JSON.stringify(opportunities, null, 2)}

Respond with a JSON array (top matches first):
[
  {
    "opportunity_id": "<id>",
    "match_score": 0-100,
    "reasons": ["short why-fit reasons"],
    "strengths": ["where student exceeds requirements"],
    "concerns": ["where student falls short"],
    "matched_skills": ["skill names from the opportunity's requiredSkills that the student already has"],
    "missing_skills": ["skill names from the opportunity's requiredSkills that the student does NOT have"],
    "recommended_skills_to_learn": ["top 3 missing skills the student should learn first for this role"],
    "learning_paths": [
      { "skill": "<one of the missing skills>", "resources": ["book/course/tutorial names"], "estimated_weeks": number }
    ]
  }
]
Include at most 8 opportunities. Only include opportunities with match_score >= 40.`
  try {
    const res = await llmJson<RecommendationItem[]>(REC_SYSTEM, userPrompt, { temperature: 0.2 })
    if (res.ok && Array.isArray(res.data)) return res.data
  } catch (e) {
    console.warn('[recommendInternships] LLM failed, using weightedSkillMatch fallback:', e instanceof Error ? e.message : e)
  }
  return recommendInternshipsFallback(student, opportunities, weightedSkillMatch)
}

// ============================================================================
// 5. CANDIDATE MATCHING (industry side: rank candidates for a job)
// ============================================================================

export interface CandidateMatchItem {
  student_id: string
  match_score: number
  fit_reasons: string[]
  risk_factors: string[]
  shortlist_recommendation: 'strong' | 'yes' | 'maybe' | 'no'
}

const CANDIDATE_SYSTEM = `You are a senior recruiter matching candidates to a job.
Rank candidates by fit and explain. Respond with ONLY a valid JSON array.`

export async function matchCandidates(
  opportunity: {
    title: string
    type: string
    description: string | null
    requiredSkills: Array<{ name: string; importance: string; weight?: number }>
    minimumCgpa: number | null
  },
  candidates: Array<{
    id: string
    degree: string | null
    cgpa: number | null
    graduationYear: number | null
    skills: Array<{ name: string; proficiency: string }>
  }>
): Promise<CandidateMatchItem[]> {
  if (candidates.length === 0) return []
  if (!(await isLlmAvailable())) {
    return matchCandidatesFallback(opportunity, candidates, weightedSkillMatch)
  }
  const userPrompt = `Opportunity:
${JSON.stringify(opportunity, null, 2)}

Candidates:
${JSON.stringify(candidates, null, 2)}

Respond with JSON array (best matches first):
[
  {
    "student_id": "<id>",
    "match_score": 0-100,
    "fit_reasons": ["why they fit"],
    "risk_factors": ["concerns"],
    "shortlist_recommendation": "strong|yes|maybe|no"
  }
]
Include at most 10 candidates, sorted by match_score desc.`
  try {
    const res = await llmJson<CandidateMatchItem[]>(CANDIDATE_SYSTEM, userPrompt, { temperature: 0.2 })
    if (res.ok && Array.isArray(res.data)) return res.data
  } catch (e) {
    console.warn('[matchCandidates] LLM failed, using built-in fallback:', e instanceof Error ? e.message : e)
  }
  return matchCandidatesFallback(opportunity, candidates, weightedSkillMatch)
}

// ============================================================================
// 6. INDUSTRY SKILL DEMAND PREDICTION
//    Uses historical demand observations + LLM reasoning to predict next month.
// ============================================================================

export interface DemandPredictionItem {
  skill: string
  predicted_demand: number
  trend: 'rising' | 'stable' | 'declining'
  confidence: number // 0-100
  note: string
}

const DEMAND_SYSTEM = `You are an industry labour-market analyst.
Given historical monthly demand counts for several skills, predict the next month's demand
and explain the trend. Respond with ONLY a valid JSON array.`

export async function predictSkillDemand(
  history: Array<{ skill: string; industry: string | null; months: Array<{ month: string; count: number }> }>
): Promise<DemandPredictionItem[]> {
  if (history.length === 0) return []
  if (!(await isLlmAvailable())) {
    return predictSkillDemandFallback(history)
  }
  const userPrompt = `Historical demand data:
${JSON.stringify(history, null, 2)}

Respond with JSON array:
[
  {
    "skill": "<name>",
    "predicted_demand": number,
    "trend": "rising|stable|declining",
    "confidence": 0-100,
    "note": "1 short sentence"
  }
]
One entry per skill in the input. predicted_demand should be a plausible next-month value consistent with the trend.`
  try {
    const res = await llmJson<DemandPredictionItem[]>(DEMAND_SYSTEM, userPrompt, { temperature: 0.3 })
    if (res.ok && Array.isArray(res.data)) return res.data
  } catch (e) {
    console.warn('[predictSkillDemand] LLM failed, using built-in fallback:', e instanceof Error ? e.message : e)
  }
  return predictSkillDemandFallback(history)
}

// ============================================================================
// Bonus: AI assistant for natural-language career questions (chatbot)
// ============================================================================

export async function careerAssistantAnswer(
  question: string,
  studentContext?: {
    degree?: string | null
    cgpa?: number | null
    skills?: Array<{ name: string; proficiency: string }>
    targetRole?: string
  }
): Promise<string> {
  if (!(await isLlmAvailable())) {
    return careerAssistantFallback(question, studentContext)
  }
  const sys = `You are AcademiaConnect AI, an empathetic career mentor for university students.
Give concise, actionable, structured answers. Use markdown bullets where helpful.
Do not invent facts about the user that weren't provided.`
  const ctx = studentContext
    ? `\n\nStudent context:\n${JSON.stringify(studentContext, null, 2)}`
    : ''
  try {
    const answer = await llmText(sys, `Question: ${question}${ctx}`, { temperature: 0.5 })
    if (answer && answer.trim().length > 0) return answer
  } catch (e) {
    console.warn('[careerAssistantAnswer] LLM failed, using built-in fallback:', e instanceof Error ? e.message : e)
  }
  return careerAssistantFallback(question, studentContext)
}

// ============================================================================
// Convenience: persist + fetch skill dictionary so AI calls don't drift
// ============================================================================

export async function getSkillDictionary(): Promise<Array<{ id: string; name: string; category: string | null }>> {
  const skills = await db.skill.findMany({ select: { id: true, skillName: true, category: true } })
  return skills.map((s) => ({ id: s.id, name: s.skillName, category: s.category }))
}

// ============================================================================
// Weighted skill-matching algorithm (deterministic, no LLM).
// Used as a fast pre-filter and as a transparent match % that the UI can
// show alongside the LLM's qualitative reasons. Satisfies item #8.
// ============================================================================

const PROFICIENCY_WEIGHT: Record<string, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  expert: 4,
}

export interface WeightedMatchResult {
  opportunityId: string
  matchPercentage: number         // 0-100
  matchedSkills: string[]         // student has these
  missingSkills: string[]         // student lacks these (required)
  missingPreferred: string[]      // student lacks these (preferred, lower weight)
  matchBreakdown: Array<{ skill: string; importance: string; weight: number; has: boolean; contribution: number }>
}

export function weightedSkillMatch(
  studentSkills: Array<{ name: string; proficiency: string }>,
  opportunity: {
    id: string
    requiredSkills: Array<{ name: string; importance: string; weight?: number }>
  }
): WeightedMatchResult {
  const studentSet = new Map<string, number>()
  for (const s of studentSkills) {
    studentSet.set(s.name.toLowerCase(), PROFICIENCY_WEIGHT[s.proficiency] || 1)
  }

  let totalWeight = 0
  let earnedWeight = 0
  const matchedSkills: string[] = []
  const missingSkills: string[] = []
  const missingPreferred: string[] = []
  const breakdown: WeightedMatchResult['matchBreakdown'] = []

  for (const rs of opportunity.requiredSkills) {
    const w = rs.weight ?? 1.0
    const importanceMultiplier = rs.importance === 'required' ? 2.0 : 1.0
    const effectiveWeight = w * importanceMultiplier
    totalWeight += effectiveWeight

    const has = studentSet.has(rs.name.toLowerCase())
    let contribution = 0
    if (has) {
      contribution = effectiveWeight
      earnedWeight += contribution
      matchedSkills.push(rs.name)
    } else if (rs.importance === 'required') {
      missingSkills.push(rs.name)
    } else {
      missingPreferred.push(rs.name)
    }
    breakdown.push({ skill: rs.name, importance: rs.importance, weight: w, has, contribution })
  }

  const matchPercentage = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0
  return {
    opportunityId: opportunity.id,
    matchPercentage,
    matchedSkills,
    missingSkills,
    missingPreferred,
    matchBreakdown: breakdown,
  }
}

// ============================================================================
// Recommendation invalidation helper (item #8: "Ensure recommendations update
// whenever the user adds, edits or removes skills or uploads a new resume").
// Call this from any mutation that changes the student's skill profile.
// ============================================================================

export async function invalidateRecommendations(studentId: string): Promise<void> {
  try {
    await db.recommendation.deleteMany({ where: { studentId } })
  } catch (e) {
    console.error('[invalidateRecommendations] failed:', e)
  }
}
