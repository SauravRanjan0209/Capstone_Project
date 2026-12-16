// ============================================================================
// Built-in rule-based & deterministic fallbacks for all AI modules.
// Used automatically when the external LLM (z-ai-web-dev-sdk) is unavailable
// (e.g., on Vercel without .z-ai-config) so every AI tab works reliably.
// ============================================================================

import type {
  CandidateMatchItem,
  DemandPredictionItem,
  RecommendationItem,
  SkillGapResult,
  SkillMappingItem,
  SkillMappingResult,
  WeightedMatchResult,
} from './modules'

const PROFICIENCY_RANK: Record<string, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  expert: 4,
}

const ROLE_SKILL_REQUIREMENTS: Record<string, Array<{ skill: string; required: 'intermediate' | 'advanced' }>> = {
  'Full Stack Developer': [
    { skill: 'JavaScript', required: 'advanced' },
    { skill: 'TypeScript', required: 'intermediate' },
    { skill: 'React', required: 'advanced' },
    { skill: 'Next.js', required: 'intermediate' },
    { skill: 'Node.js', required: 'advanced' },
    { skill: 'PostgreSQL', required: 'intermediate' },
    { skill: 'REST APIs', required: 'intermediate' },
    { skill: 'Docker', required: 'intermediate' },
  ],
  'Frontend Developer': [
    { skill: 'JavaScript', required: 'advanced' },
    { skill: 'TypeScript', required: 'intermediate' },
    { skill: 'React', required: 'advanced' },
    { skill: 'Next.js', required: 'intermediate' },
    { skill: 'HTML', required: 'advanced' },
    { skill: 'CSS', required: 'advanced' },
    { skill: 'Tailwind CSS', required: 'intermediate' },
  ],
  'Backend Developer': [
    { skill: 'Node.js', required: 'advanced' },
    { skill: 'TypeScript', required: 'intermediate' },
    { skill: 'Python', required: 'intermediate' },
    { skill: 'PostgreSQL', required: 'advanced' },
    { skill: 'Redis', required: 'intermediate' },
    { skill: 'REST APIs', required: 'advanced' },
    { skill: 'Docker', required: 'intermediate' },
  ],
  'Machine Learning Engineer': [
    { skill: 'Python', required: 'advanced' },
    { skill: 'Machine Learning', required: 'advanced' },
    { skill: 'Deep Learning', required: 'intermediate' },
    { skill: 'scikit-learn', required: 'advanced' },
    { skill: 'PyTorch', required: 'intermediate' },
    { skill: 'TensorFlow', required: 'intermediate' },
    { skill: 'Pandas', required: 'intermediate' },
    { skill: 'Docker', required: 'intermediate' },
  ],
  'Data Scientist': [
    { skill: 'Python', required: 'advanced' },
    { skill: 'SQL', required: 'advanced' },
    { skill: 'Machine Learning', required: 'advanced' },
    { skill: 'Statistics', required: 'advanced' },
    { skill: 'Pandas', required: 'advanced' },
    { skill: 'NumPy', required: 'intermediate' },
    { skill: 'scikit-learn', required: 'intermediate' },
    { skill: 'Data Analysis', required: 'advanced' },
  ],
  'Data Analyst': [
    { skill: 'SQL', required: 'advanced' },
    { skill: 'Python', required: 'intermediate' },
    { skill: 'Data Analysis', required: 'advanced' },
    { skill: 'Tableau', required: 'intermediate' },
    { skill: 'Power BI', required: 'intermediate' },
    { skill: 'Statistics', required: 'intermediate' },
  ],
  'Cloud DevOps Engineer': [
    { skill: 'AWS', required: 'advanced' },
    { skill: 'Docker', required: 'advanced' },
    { skill: 'Kubernetes', required: 'intermediate' },
    { skill: 'Terraform', required: 'intermediate' },
    { skill: 'CI/CD', required: 'advanced' },
    { skill: 'Linux', required: 'advanced' },
  ],
  'Cybersecurity Analyst': [
    { skill: 'Cybersecurity', required: 'advanced' },
    { skill: 'Linux', required: 'advanced' },
    { skill: 'Cloud Security', required: 'intermediate' },
    { skill: 'Python', required: 'intermediate' },
    { skill: 'Critical Thinking', required: 'intermediate' },
  ],
  'UI/UX Designer': [
    { skill: 'UI/UX Design', required: 'advanced' },
    { skill: 'Figma', required: 'advanced' },
    { skill: 'HTML', required: 'intermediate' },
    { skill: 'CSS', required: 'intermediate' },
    { skill: 'Communication', required: 'intermediate' },
  ],
  'Software Engineer': [
    { skill: 'Python', required: 'intermediate' },
    { skill: 'JavaScript', required: 'intermediate' },
    { skill: 'SQL', required: 'intermediate' },
    { skill: 'React', required: 'intermediate' },
    { skill: 'Node.js', required: 'intermediate' },
    { skill: 'REST APIs', required: 'intermediate' },
    { skill: 'Docker', required: 'intermediate' },
  ],
}

const LEARNING_RESOURCES: Record<string, { resources: string[]; weeks: number }> = {
  python: { resources: ['Python Official Tutorial', 'Real Python Practical Guides'], weeks: 2 },
  javascript: { resources: ['MDN JavaScript Guide', 'JavaScript.info'], weeks: 2 },
  typescript: { resources: ['TypeScript Handbook', 'Total TypeScript Essentials'], weeks: 2 },
  react: { resources: ['React Official Docs (react.dev)', 'Build 2 interactive dashboard projects'], weeks: 3 },
  'next.js': { resources: ['Next.js App Router Foundations', 'Vercel Next.js Learn Course'], weeks: 2 },
  'node.js': { resources: ['Node.js Official Guides', 'Build a REST API with Express/Prisma'], weeks: 2 },
  sql: { resources: ['SQLBolt Interactive Lessons', 'Mode SQL Analytics Tutorial'], weeks: 2 },
  postgresql: { resources: ['PostgreSQL Tutorial', 'Prisma + Postgres Schema Modeling'], weeks: 2 },
  mongodb: { resources: ['MongoDB University Free Courses', 'MongoDB CRUD & Aggregation Docs'], weeks: 2 },
  docker: { resources: ['Docker Getting Started Guide', 'Containerize a full-stack app'], weeks: 1 },
  kubernetes: { resources: ['Kubernetes Basics (kubernetes.io)', 'Deploy a multi-service app locally'], weeks: 3 },
  aws: { resources: ['AWS Cloud Practitioner Essentials', 'AWS Free Tier Hands-on Labs'], weeks: 3 },
  'machine learning': { resources: ['Andrew Ng ML Specialization', 'scikit-learn User Guide'], weeks: 4 },
  'deep learning': { resources: ['fast.ai Practical Deep Learning', 'PyTorch 60-Minute Blitz'], weeks: 4 },
  tensorflow: { resources: ['TensorFlow Core Tutorials', 'Keras Guides'], weeks: 3 },
  pytorch: { resources: ['PyTorch Official Tutorials', 'Build & train a classifier end-to-end'], weeks: 3 },
  'scikit-learn': { resources: ['scikit-learn Getting Started', 'Kaggle Intro to ML'], weeks: 2 },
  tableau: { resources: ['Tableau Public Starter Training', 'Build 2 interactive KPI workbooks'], weeks: 2 },
  'power bi': { resources: ['Microsoft Learn Power BI Path', 'DAX & Data Modeling Basics'], weeks: 2 },
  figma: { resources: ['Figma Learn Design Basics', 'Auto-Layout & Component Systems'], weeks: 2 },
  'ui/ux design': { resources: ['Laws of UX', 'Google UX Design Principles'], weeks: 2 },
  cybersecurity: { resources: ['OWASP Top 10 Guide', 'TryHackMe Pre-Security Path'], weeks: 3 },
}

function getLearningResource(skill: string): { resources: string[]; estimated_weeks: number } {
  const hit = LEARNING_RESOURCES[skill.toLowerCase()]
  if (hit) return { resources: hit.resources, estimated_weeks: hit.weeks }
  return {
    resources: [`Official ${skill} documentation & tutorials`, `Build a small portfolio project using ${skill}`],
    estimated_weeks: 2,
  }
}

function resolveRoleRequirements(targetRole: string): Array<{ skill: string; required: 'intermediate' | 'advanced' }> {
  const q = targetRole.trim().toLowerCase()
  const exact = Object.entries(ROLE_SKILL_REQUIREMENTS).find(([role]) => role.toLowerCase() === q)
  if (exact) return exact[1]

  if (q.includes('front') || q.includes('react') || q.includes('ui developer')) return ROLE_SKILL_REQUIREMENTS['Frontend Developer']
  if (q.includes('back') || q.includes('node') || q.includes('api')) return ROLE_SKILL_REQUIREMENTS['Backend Developer']
  if (q.includes('full')) return ROLE_SKILL_REQUIREMENTS['Full Stack Developer']
  if (q.includes('machine') || q.includes('ml') || q.includes('ai')) return ROLE_SKILL_REQUIREMENTS['Machine Learning Engineer']
  if (q.includes('scientist')) return ROLE_SKILL_REQUIREMENTS['Data Scientist']
  if (q.includes('analyst') || q.includes('bi') || q.includes('data')) return ROLE_SKILL_REQUIREMENTS['Data Analyst']
  if (q.includes('devops') || q.includes('cloud') || q.includes('sre')) return ROLE_SKILL_REQUIREMENTS['Cloud DevOps Engineer']
  if (q.includes('security') || q.includes('cyber')) return ROLE_SKILL_REQUIREMENTS['Cybersecurity Analyst']
  if (q.includes('design') || q.includes('ux') || q.includes('ui')) return ROLE_SKILL_REQUIREMENTS['UI/UX Designer']
  return ROLE_SKILL_REQUIREMENTS['Software Engineer']
}

// ----------------------------------------------------------------------------
// 1. Skill Gap Analysis Fallback
// ----------------------------------------------------------------------------
export function analyzeSkillGapFallback(
  studentSkills: Array<{ name: string; proficiency: string }>,
  targetRole: string
): SkillGapResult {
  const requirements = resolveRoleRequirements(targetRole)
  const studentMap = new Map<string, { name: string; proficiency: string; rank: number }>()
  for (const s of studentSkills) {
    studentMap.set(s.name.toLowerCase(), {
      name: s.name,
      proficiency: s.proficiency,
      rank: PROFICIENCY_RANK[s.proficiency.toLowerCase()] || 1,
    })
  }

  const strengths: SkillGapResult['strengths'] = []
  const gaps: SkillGapResult['gaps'] = []
  let earnedPoints = 0

  for (const req of requirements) {
    const reqRank = PROFICIENCY_RANK[req.required] || 2
    const owned = studentMap.get(req.skill.toLowerCase())
    if (owned && owned.rank >= reqRank) {
      earnedPoints += 1
      strengths.push({
        skill: req.skill,
        proficiency: owned.proficiency,
        note: `Meets ${req.required} requirement for ${targetRole}.`,
      })
    } else if (owned) {
      earnedPoints += 0.5
      gaps.push({
        skill: req.skill,
        required_level: req.required,
        current_level: owned.proficiency,
        gap_severity: 'low',
        recommendation: `Deepen ${req.skill} from ${owned.proficiency} to ${req.required} by building a production-style project.`,
      })
    } else {
      const lr = getLearningResource(req.skill)
      gaps.push({
        skill: req.skill,
        required_level: req.required,
        current_level: 'none',
        gap_severity: req.required === 'advanced' ? 'high' : 'medium',
        recommendation: `Learn ${req.skill} (${lr.resources[0]}).`,
      })
    }
  }

  // Also include extra student skills as supporting strengths if strengths list is short
  for (const s of studentSkills) {
    if (strengths.length >= 6) break
    if (!strengths.some((st) => st.skill.toLowerCase() === s.name.toLowerCase()) &&
        !gaps.some((g) => g.skill.toLowerCase() === s.name.toLowerCase())) {
      strengths.push({
        skill: s.name,
        proficiency: s.proficiency,
        note: 'Valuable transferable skill in your profile.',
      })
    }
  }

  const readiness = requirements.length > 0 ? Math.round((earnedPoints / requirements.length) * 100) : 50
  const highPriorityGaps = gaps.filter((g) => g.gap_severity === 'high').map((g) => g.skill)
  const mediumPriorityGaps = gaps.filter((g) => g.gap_severity !== 'high').map((g) => g.skill)

  const suggestedActions: string[] = []
  if (highPriorityGaps.length > 0) {
    suggestedActions.push(`Prioritize core missing skills first: ${highPriorityGaps.slice(0, 3).join(', ')}.`)
  }
  if (mediumPriorityGaps.length > 0) {
    suggestedActions.push(`Strengthen supporting skills: ${mediumPriorityGaps.slice(0, 3).join(', ')}.`)
  }
  suggestedActions.push(`Build 1-2 portfolio projects demonstrating ${targetRole} workflows and add them to your resume.`)
  if (strengths.length > 0) {
    suggestedActions.push(`Highlight your existing strengths (${strengths.slice(0, 3).map((s) => s.skill).join(', ')}) prominently when applying.`)
  }

  const estimatedWeeks = Math.min(24, Math.max(2, gaps.reduce((sum, g) => sum + (g.gap_severity === 'high' ? 3 : g.gap_severity === 'medium' ? 2 : 1), 0)))

  return {
    target_role: targetRole,
    overall_readiness: readiness,
    strengths,
    gaps,
    suggested_actions: suggestedActions,
    estimated_weeks_to_close: estimatedWeeks,
  }
}

// ----------------------------------------------------------------------------
// 2. Internship Recommendation Fallback (uses weightedSkillMatch)
// ----------------------------------------------------------------------------
export function recommendInternshipsFallback(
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
  }>,
  computeWeightedMatch: (
    studentSkills: Array<{ name: string; proficiency: string }>,
    opportunity: { id: string; requiredSkills: Array<{ name: string; importance: string; weight?: number }> }
  ) => WeightedMatchResult
): RecommendationItem[] {
  const scored = opportunities.map((opp) => {
    const weighted = computeWeightedMatch(student.skills, {
      id: opp.id,
      requiredSkills: opp.requiredSkills,
    })

    let score = weighted.matchPercentage
    const strengths: string[] = []
    const concerns: string[] = []
    const reasons: string[] = []

    if (weighted.matchedSkills.length > 0) {
      strengths.push(`Matches ${weighted.matchedSkills.length} key skill(s): ${weighted.matchedSkills.slice(0, 4).join(', ')}`)
      reasons.push(`${weighted.matchPercentage}% weighted skill alignment with ${opp.title}`)
    } else {
      reasons.push(`${opp.title} (${opp.workMode || 'onsite'}, ${opp.location || 'India'})`)
    }

    if (student.cgpa !== null && opp.minimumCgpa !== null) {
      if (student.cgpa >= opp.minimumCgpa) {
        score = Math.min(100, score + 5)
        strengths.push(`CGPA ${student.cgpa.toFixed(2)} meets the ${opp.minimumCgpa} minimum requirement`)
      } else {
        score = Math.max(0, score - 10)
        concerns.push(`CGPA ${student.cgpa.toFixed(2)} is below the ${opp.minimumCgpa} requirement`)
      }
    }

    const allMissing = [...weighted.missingSkills, ...weighted.missingPreferred]
    if (weighted.missingSkills.length > 0) {
      concerns.push(`Missing required skill(s): ${weighted.missingSkills.join(', ')}`)
    } else if (weighted.missingPreferred.length > 0) {
      concerns.push(`Preferred skill(s) to pick up: ${weighted.missingPreferred.join(', ')}`)
    }

    const topMissing = allMissing.slice(0, 3)
    const learningPaths = topMissing.map((skill) => ({
      skill,
      ...getLearningResource(skill),
    }))

    return {
      opportunity_id: opp.id,
      match_score: Math.round(score),
      reasons,
      strengths,
      concerns,
      matched_skills: weighted.matchedSkills,
      missing_skills: allMissing,
      recommended_skills_to_learn: topMissing,
      learning_paths: learningPaths,
    } satisfies RecommendationItem
  })

  scored.sort((a, b) => b.match_score - a.match_score)
  const strong = scored.filter((item) => item.match_score >= 40).slice(0, 8)
  return strong.length > 0 ? strong : scored.slice(0, 5)
}

// ----------------------------------------------------------------------------
// 3. Candidate Matching Fallback
// ----------------------------------------------------------------------------
export function matchCandidatesFallback(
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
  }>,
  computeWeightedMatch: (
    studentSkills: Array<{ name: string; proficiency: string }>,
    opp: { id: string; requiredSkills: Array<{ name: string; importance: string; weight?: number }> }
  ) => WeightedMatchResult
): CandidateMatchItem[] {
  const ranked = candidates.map((c) => {
    const weighted = computeWeightedMatch(c.skills, {
      id: opportunity.title,
      requiredSkills: opportunity.requiredSkills,
    })

    let score = weighted.matchPercentage
    const fitReasons: string[] = []
    const riskFactors: string[] = []

    if (weighted.matchedSkills.length > 0) {
      fitReasons.push(`Has ${weighted.matchedSkills.length} matching skill(s): ${weighted.matchedSkills.slice(0, 5).join(', ')}`)
    }
    if (c.cgpa !== null && opportunity.minimumCgpa !== null) {
      if (c.cgpa >= opportunity.minimumCgpa) {
        score = Math.min(100, score + 5)
        fitReasons.push(`CGPA ${c.cgpa.toFixed(2)} meets minimum ${opportunity.minimumCgpa}`)
      } else {
        score = Math.max(0, score - 12)
        riskFactors.push(`CGPA ${c.cgpa.toFixed(2)} is below minimum ${opportunity.minimumCgpa}`)
      }
    }
    if (c.degree) fitReasons.push(`Degree: ${c.degree}${c.graduationYear ? ` (${c.graduationYear})` : ''}`)

    if (weighted.missingSkills.length > 0) {
      riskFactors.push(`Missing required skill(s): ${weighted.missingSkills.join(', ')}`)
    }
    if (fitReasons.length === 0) {
      fitReasons.push('Matches general candidate pool criteria')
    }

    const shortlist_recommendation: CandidateMatchItem['shortlist_recommendation'] =
      score >= 80 ? 'strong' : score >= 60 ? 'yes' : score >= 40 ? 'maybe' : 'no'

    return {
      student_id: c.id,
      match_score: Math.round(score),
      fit_reasons: fitReasons,
      risk_factors: riskFactors,
      shortlist_recommendation,
    } satisfies CandidateMatchItem
  })

  ranked.sort((a, b) => b.match_score - a.match_score)
  return ranked.slice(0, 10)
}

// ----------------------------------------------------------------------------
// 4. Curriculum Skill Mapping Fallback
// ----------------------------------------------------------------------------
function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function mapSubjectToSkillsFallback(
  subjectName: string,
  syllabus: string,
  candidateSkills: string[]
): SkillMappingResult {
  const titleLower = subjectName.toLowerCase()
  const bodyLower = syllabus.toLowerCase()
  const combined = `${subjectName}\n${syllabus}`

  const matched: SkillMappingItem[] = []
  const missing: string[] = []

  for (const skill of candidateSkills) {
    const escaped = escapeRegex(skill)
    const regex = new RegExp(`(?<![A-Za-z0-9+#.])${escaped}(?![A-Za-z0-9+#.])`, 'gi')
    const titleMatches = (subjectName.match(regex) || []).length
    const bodyMatches = (syllabus.match(regex) || []).length
    const total = titleMatches * 2 + bodyMatches

    // Also match common semantic aliases in academic syllabi
    const lower = skill.toLowerCase()
    const semanticBoost =
      (lower === 'sql' && /\b(relational|normalization|queries|database)\b/i.test(combined)) ||
      (lower === 'data analysis' && /\b(analytics|visualization|dashboards|statistics)\b/i.test(combined)) ||
      (lower === 'machine learning' && /\b(supervised|unsupervised|regression|classification|neural)\b/i.test(combined)) ||
      (lower === 'rest apis' && /\b(rest|api|http|backend|endpoints)\b/i.test(combined)) ||
      (lower === 'cybersecurity' && /\b(owasp|cryptography|security|hacking|forensics)\b/i.test(combined)) ||
      (lower === 'ci/cd' && /\b(pipeline|devops|continuous integration|deployment)\b/i.test(combined)) ||
      (lower === 'project management' && /\b(sdlc|agile|planning|requirements)\b/i.test(combined))

    if (total > 0 || semanticBoost) {
      const score = Math.min(96, Math.round(58 + total * 12 + (semanticBoost ? 14 : 0) + (titleLower.includes(lower) ? 10 : 0)))
      const coverage_level: SkillMappingItem['coverage_level'] =
        score >= 82 ? 'advanced' : score >= 68 ? 'intermediate' : 'basic'
      matched.push({
        skill_name: skill,
        coverage_level,
        mapping_score: score,
        rationale: titleMatches > 0
          ? `Directly featured in subject title "${subjectName}" and syllabus.`
          : bodyMatches > 0
            ? `Explicitly referenced in syllabus/outcomes (${bodyMatches} mention${bodyMatches > 1 ? 's' : ''}).`
            : `Aligned via related curriculum concepts in ${subjectName}.`,
      })
    } else if (bodyLower.length > 0) {
      missing.push(skill)
    } else {
      missing.push(skill)
    }
  }

  matched.sort((a, b) => b.mapping_score - a.mapping_score)
  const topMatched = matched.slice(0, 12)
  const matchedSet = new Set(topMatched.map((m) => m.skill_name))
  const finalMissing = candidateSkills.filter((s) => !matchedSet.has(s))

  const alignment_summary = topMatched.length > 0
    ? `${subjectName} aligns with ${topMatched.length} industry skill(s), led by ${topMatched.slice(0, 4).map((m) => m.skill_name).join(', ')}. Adding hands-on labs or projects can strengthen applied depth further.`
    : `No direct keyword matches were detected in the syllabus for ${subjectName}. Adding explicit tools, frameworks, and lab outcomes will improve skill mapping accuracy.`

  return {
    matched_skills: topMatched,
    missing_skills: finalMissing,
    alignment_summary,
  }
}

// ----------------------------------------------------------------------------
// 5. Skill Demand Prediction Fallback (linear trend over monthly counts)
// ----------------------------------------------------------------------------
export function predictSkillDemandFallback(
  history: Array<{ skill: string; industry: string | null; months: Array<{ month: string; count: number }> }>
): DemandPredictionItem[] {
  const bySkill = new Map<string, Map<string, number[]>>()
  for (const h of history) {
    let monthMap = bySkill.get(h.skill)
    if (!monthMap) {
      monthMap = new Map()
      bySkill.set(h.skill, monthMap)
    }
    for (const m of h.months) {
      const arr = monthMap.get(m.month) || []
      arr.push(m.count)
      monthMap.set(m.month, arr)
    }
  }

  const predictions: DemandPredictionItem[] = []
  for (const [skill, monthMap] of bySkill.entries()) {
    const orderedMonths = Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, counts]) => counts.reduce((s, c) => s + c, 0) / counts.length)

    if (orderedMonths.length === 0) continue

    const n = orderedMonths.length
    const last = orderedMonths[n - 1]
    const first = orderedMonths[0]
    const avgDelta = n > 1 ? (last - first) / (n - 1) : 0
    const predicted = Math.max(5, Math.round(last + avgDelta))
    const pctChange = first > 0 ? ((last - first) / first) * 100 : 0

    const trend: DemandPredictionItem['trend'] =
      pctChange >= 8 ? 'rising' : pctChange <= -8 ? 'declining' : 'stable'

    const confidence = Math.min(92, Math.max(60, 62 + n * 4))
    const note =
      trend === 'rising'
        ? `Demand grew ~${Math.round(pctChange)}% across recent months; projected to reach ~${predicted}.`
        : trend === 'declining'
          ? `Demand eased ~${Math.abs(Math.round(pctChange))}% recently; projected near ${predicted}.`
          : `Steady hiring demand around ${Math.round(last)} with next-month projection of ${predicted}.`

    predictions.push({
      skill,
      predicted_demand: predicted,
      trend,
      confidence,
      note,
    })
  }

  predictions.sort((a, b) => b.predicted_demand - a.predicted_demand)
  return predictions
}

// ----------------------------------------------------------------------------
// 6. Career Assistant Fallback
// ----------------------------------------------------------------------------
export function careerAssistantFallback(
  question: string,
  studentContext?: {
    degree?: string | null
    cgpa?: number | null
    skills?: Array<{ name: string; proficiency: string }>
    targetRole?: string
  }
): string {
  const q = question.toLowerCase()
  const skills = studentContext?.skills || []
  const skillNames = skills.map((s) => s.name)
  const profileSummary = [
    studentContext?.degree ? `Degree: **${studentContext.degree}**` : null,
    studentContext?.cgpa != null ? `CGPA: **${studentContext.cgpa.toFixed(2)}**` : null,
    skillNames.length > 0 ? `Skills (${skillNames.length}): **${skillNames.slice(0, 8).join(', ')}**${skillNames.length > 8 ? ', ...' : ''}` : null,
  ].filter(Boolean)

  const contextBlock = profileSummary.length > 0
    ? `Based on your current profile (${profileSummary.join(' · ')}):\n\n`
    : ''

  if (q.includes('resume') || q.includes('cv')) {
    return `${contextBlock}Here are actionable ways to strengthen your resume:\n- **Lead with impact**: Quantify projects and internships (e.g., latency reduced, users served, accuracy achieved).\n- **Align keywords**: Mirror required skills from target roles in your Skills and Projects sections.\n- **Verify with the Resume Analyzer**: Upload your PDF/DOCX in the **Resumes** tab to extract skills automatically and check your role fit score.`
  }

  if (q.includes('interview') || q.includes('prepare') || q.includes('prep')) {
    return `${contextBlock}A focused 3-part interview prep plan:\n- **Core fundamentals**: Review data structures, SQL queries, and system design basics relevant to your target role.\n- **Deep dive on your projects**: Be ready to explain architecture decisions, trade-offs, and debugging stories for the skills on your profile${skillNames.length > 0 ? ` (${skillNames.slice(0, 4).join(', ')})` : ''}.\n- **Mock practice**: Time yourself on 2 coding/case problems daily and prepare 3 concise STAR-format behavioral stories.`
  }

  if (q.includes('skill') || q.includes('learn') || q.includes('gap') || q.includes('roadmap')) {
    const gapTarget = studentContext?.targetRole || 'Full Stack Developer'
    const gap = analyzeSkillGapFallback(skills, gapTarget)
    const topGaps = gap.gaps.slice(0, 4).map((g) => `- **${g.skill}** (${g.gap_severity} priority): ${g.recommendation}`)
    return `${contextBlock}Here is a practical skill roadmap (against **${gap.target_role}**, ~${gap.overall_readiness}% current readiness):\n${topGaps.length > 0 ? topGaps.join('\n') : '- Your core skills already cover the primary requirements—focus on building an end-to-end capstone project.'}\n\nTip: Run any custom role in the **Skill Gap** tab to get a tailored breakdown.`
  }

  if (q.includes('intern') || q.includes('job') || q.includes('apply') || q.includes('opportunit') || q.includes('recommend')) {
    return `${contextBlock}To maximize your internship & placement callbacks:\n- **Target high-fit openings**: Open the **AI Recommendations** tab to generate ranked matches from your current skills.\n- **Close 1-2 missing required skills**: Even adding a small project with a missing required skill significantly boosts your match percentage.\n- **Apply early**: Check deadlines in **Opportunities** and tailor a short cover note highlighting your strongest matching skills.`
  }

  return `${contextBlock}Here are recommended next steps you can take right now:\n- **Check your role readiness**: Open **Skill Gap** and enter your target role to see exact strengths, missing skills, and estimated weeks to close them.\n- **Generate matched openings**: Visit **AI Recommendations** to rank published internships and jobs against your skill profile.\n- **Keep your profile updated**: Upload an updated resume or add newly learned skills in **My Skills** so recommendations stay accurate.`
}
