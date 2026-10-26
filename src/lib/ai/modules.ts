import { llmJson, llmText } from './llm'
import { db } from '@/lib/db'

// ============================================================================
// 1. RESUME ANALYSIS
//    Extracts structured skills + summary from free-form resume text.
// ============================================================================

export interface ResumeAnalysisResult {
  skills: Array<{ name: string; proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert'; evidence: string }>
  summary: string
  experience_years: number
  education: Array<{ degree: string; institution: string; year: string }>
  highlights: string[]
  recommended_roles: string[]
}

const RESUME_SYSTEM = `You are an expert technical recruiter and resume parser.
Given the plain-text content of a student's resume, extract structured information.
Respond with ONLY a valid JSON object, no markdown, no explanation.`

export async function analyzeResume(resumeText: string): Promise<ResumeAnalysisResult> {
  const userPrompt = `Analyze this resume text and respond with JSON of the shape:
{
  "skills": [{ "name": "string", "proficiency": "beginner|intermediate|advanced|expert", "evidence": "short reason" }],
  "summary": "2-3 sentence professional summary",
  "experience_years": number,
  "education": [{ "degree": "", "institution": "", "year": "" }],
  "highlights": ["string", "..."],
  "recommended_roles": ["string", "..."]
}

Resume text:
"""
${resumeText.slice(0, 8000)}
"""
`
  const res = await llmJson<ResumeAnalysisResult>(RESUME_SYSTEM, userPrompt, { temperature: 0.2 })
  if (!res.ok || !res.data) {
    throw new Error(res.error || 'Resume analysis failed')
  }
  return res.data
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
  const res = await llmJson<SkillMappingResult>(MAPPING_SYSTEM, userPrompt, { temperature: 0.2 })
  if (!res.ok || !res.data) throw new Error(res.error || 'Skill mapping failed')
  return res.data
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
  const res = await llmJson<SkillGapResult>(GAP_SYSTEM, userPrompt, { temperature: 0.3 })
  if (!res.ok || !res.data) throw new Error(res.error || 'Skill gap analysis failed')
  return res.data
}

// ============================================================================
// 4. INTERNSHIP RECOMMENDATION
//    Ranks eligible internships for a student and explains why.
// ============================================================================

export interface RecommendationItem {
  opportunity_id: string
  match_score: number // 0-100
  reasons: string[]
  strengths: string[]
  concerns: string[]
}

const REC_SYSTEM = `You are an intelligent internship recommender.
Match a student profile against a set of opportunities, ranking them by fit.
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
    requiredSkills: Array<{ name: string; importance: string }>
    minimumCgpa: number | null
    location: string | null
    workMode: string | null
  }>
): Promise<RecommendationItem[]> {
  if (opportunities.length === 0) return []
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
    "concerns": ["where student falls short"]
  }
]
Include at most 8 opportunities. Only include opportunities with match_score >= 40.`
  const res = await llmJson<RecommendationItem[]>(REC_SYSTEM, userPrompt, { temperature: 0.2 })
  if (!res.ok || !res.data) throw new Error(res.error || 'Recommendation failed')
  return res.data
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
    requiredSkills: Array<{ name: string; importance: string }>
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
  const res = await llmJson<CandidateMatchItem[]>(CANDIDATE_SYSTEM, userPrompt, { temperature: 0.2 })
  if (!res.ok || !res.data) throw new Error(res.error || 'Candidate matching failed')
  return res.data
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
  const res = await llmJson<DemandPredictionItem[]>(DEMAND_SYSTEM, userPrompt, { temperature: 0.3 })
  if (!res.ok || !res.data) throw new Error(res.error || 'Demand prediction failed')
  return res.data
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
  const sys = `You are AcademiaConnect AI, an empathetic career mentor for university students.
Give concise, actionable, structured answers. Use markdown bullets where helpful.
Do not invent facts about the user that weren't provided.`
  const ctx = studentContext
    ? `\n\nStudent context:\n${JSON.stringify(studentContext, null, 2)}`
    : ''
  return llmText(sys, `Question: ${question}${ctx}`, { temperature: 0.5 })
}

// ============================================================================
// Convenience: persist + fetch skill dictionary so AI calls don't drift
// ============================================================================

export async function getSkillDictionary(): Promise<Array<{ id: string; name: string; category: string | null }>> {
  const skills = await db.skill.findMany({ select: { id: true, skillName: true, category: true } })
  return skills.map((s) => ({ id: s.id, name: s.skillName, category: s.category }))
}
