// ============================================================================
// Built-in fallback resume analyzer — pure TypeScript, zero external deps.
// Used when BOTH the LLM (z-ai-web-dev-sdk) AND the Python model service
// (port 8001) are unavailable. Ensures resume analysis NEVER fails.
//
// Extracts: technical skills, contact info, education, years of experience,
// sections (summary/experience/education/skills/projects), recommended roles,
// and a basic resume score.
// ============================================================================

import { SKILL_DICTIONARY, type SkillCategory } from './skill-dictionary'

export interface FallbackAnalysisResult {
  skills: Array<{ name: string; proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert'; evidence: string }>
  technical_skills: Array<{ name: string; proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert'; evidence: string }>
  soft_skills: Array<{ name: string; proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert'; evidence: string }>
  summary: string
  experience_years: number
  education: Array<{ degree: string; institution: string; year: string }>
  work_experience: Array<{ role: string; company: string; duration: string; description: string }>
  projects: Array<{ name: string; description: string; technologies: string[] }>
  certifications: Array<{ name: string; issuer: string; year: string }>
  keywords: string[]
  highlights: string[]
  recommended_roles: string[]
  missing_skills: string[]
  resume_score: number
  improvement_suggestions: string[]
  _source: 'builtin-fallback'  // marker so the frontend knows this is fallback output
}

// ---------- Skill categorisation ----------
const SOFT_SKILLS = new Set([
  'Communication', 'Leadership', 'Teamwork', 'Project Management',
  'Critical Thinking', 'Problem Solving', 'Time Management', 'Adaptability',
  'Creativity', 'Collaboration', 'Agile', 'Scrum', 'Mentoring',
])

// ---------- Role inference from skills ----------
const ROLE_SKILL_MAP: Record<string, string[]> = {
  'Frontend Developer': ['React', 'Vue', 'Angular', 'JavaScript', 'TypeScript', 'HTML', 'CSS', 'Tailwind CSS'],
  'Backend Developer': ['Node.js', 'Express', 'Python', 'Java', 'Spring Boot', 'PostgreSQL', 'MySQL', 'MongoDB', 'REST APIs'],
  'Full Stack Developer': ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'REST APIs'],
  'Data Scientist': ['Python', 'Machine Learning', 'Pandas', 'NumPy', 'scikit-learn', 'TensorFlow', 'PyTorch'],
  'ML Engineer': ['Python', 'Machine Learning', 'TensorFlow', 'PyTorch', 'Docker', 'Kubernetes'],
  'DevOps Engineer': ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'Jenkins', 'CI/CD', 'Linux'],
  'Mobile Developer': ['Flutter', 'React Native', 'Android', 'iOS', 'Swift', 'Kotlin'],
  'Cloud Engineer': ['AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform'],
}

function inferRoles(skills: string[]): string[] {
  const skillLower = new Set(skills.map((s) => s.toLowerCase()))
  const scores: Array<[string, number]> = []
  for (const [role, roleSkills] of Object.entries(ROLE_SKILL_MAP)) {
    const matches = roleSkills.filter((s) => skillLower.has(s.toLowerCase())).length
    if (matches >= 2) {
      scores.push([role, matches])
    }
  }
  scores.sort((a, b) => b[1] - a[1])
  return scores.slice(0, 3).map(([r]) => r)
}

// ---------- Skill extraction ----------
function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function extractSkillsFromText(text: string): string[] {
  const found = new Set<string>()
  const foundLower = new Set<string>()
  for (const skill of SKILL_DICTIONARY) {
    const escaped = escapeRegex(skill)
    // Word-boundary match, case-insensitive
    const pattern = new RegExp(`(?<![A-Za-z0-9+#.])${escaped}(?![A-Za-z0-9+#.])`, 'i')
    if (pattern.test(text)) {
      if (!foundLower.has(skill.toLowerCase())) {
        found.add(skill)
        foundLower.add(skill.toLowerCase())
      }
    }
  }
  return Array.from(found)
}

// ---------- Contact extraction ----------
function extractContact(text: string) {
  const emailRe = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/
  const phoneRe = /(\+?\d[\d\s\-().]{8,}\d)/
  const email = text.match(emailRe)
  const phone = text.match(phoneRe)
  let name = ''
  for (const line of text.split('\n')) {
    const l = line.trim()
    if (!l) continue
    if (email && email[0].includes(l)) continue
    if (phone && phone[0].includes(l)) continue
    if (/[|@]/.test(l) || /linkedin/i.test(l) || /github/i.test(l)) continue
    if (l.length > 60) continue
    name = l
    break
  }
  return {
    name,
    email: email?.[0] || '',
    phone: phone?.[0] || '',
  }
}

// ---------- Education extraction ----------
function extractEducation(text: string) {
  const edu: Array<{ degree: string; institution: string; year: string }> = []
  const degreeRe = /(Bachelor(?:'s)?(?:\s+of\s+(?:Science|Arts|Engineering|Technology))?|Master(?:'s)?(?:\s+of\s+(?:Science|Arts|Engineering|Technology|Business Administration))?|MBA|Ph\.?D\.?|B\.?Tech\.?|M\.?Tech\.?|B\.E\.|M\.E\.|B\.S\.|M\.S\.|MCA|BCA|Associate(?:'s)?(?:\s+of\s+(?:Science|Arts))?)/gi
  const matches = [...text.matchAll(degreeRe)]
  const seen = new Set<string>()
  for (const m of matches) {
    const degree = m[0].trim()
    if (!seen.has(degree.toLowerCase())) {
      seen.add(degree.toLowerCase())
      edu.push({ degree, institution: '', year: '' })
    }
  }
  return edu.slice(0, 5)
}

// ---------- Section extraction ----------
function extractSections(text: string): Record<string, string> {
  const sections: Record<string, string> = {
    summary: '', experience: '', education: '', skills: '', projects: '', certifications: '',
  }
  const sectionRe = /\n([A-Z][A-Z /&]+)\n/g
  const matches = [...text.matchAll(sectionRe)]
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i]
    const header = m[1].trim().toLowerCase()
    const start = m.index! + m[0].length
    const end = i + 1 < matches.length ? matches[i + 1].index! : text.length
    const body = text.slice(start, end).trim()
    if (/summary|profile|objective/.test(header)) sections.summary = body
    else if (/experience|employment|work/.test(header)) sections.experience = body
    else if (/education/.test(header)) sections.education = body
    else if (/skill/.test(header)) sections.skills = body
    else if (/project/.test(header)) sections.projects = body
    else if (/certif/.test(header)) sections.certifications = body
  }
  return sections
}

// ---------- Years of experience ----------
function estimateYearsExperience(text: string): number {
  const yearsRe = /(\d{1,2})\+?\s*(?:years|yrs)\s*(?:of)?\s*experience/gi
  const matches = [...text.matchAll(yearsRe)]
  if (matches.length > 0) {
    const years = matches.map((m) => parseInt(m[1], 10)).filter((y) => y <= 40)
    if (years.length > 0) return Math.max(...years)
  }
  // Fallback: count "at <Company>" patterns
  const jobRe = /\b(?:at|@)\s+[A-Z][a-zA-Z& ]{2,40}/gi
  const jobMatches = text.match(jobRe) || []
  return Math.min(Math.floor(jobMatches.length / 2), 15)
}

// ---------- Resume score ----------
function calculateResumeScore(
  skillsCount: number,
  hasSummary: boolean,
  hasExperience: boolean,
  hasEducation: boolean,
  hasProjects: boolean,
  textLength: number,
): number {
  let score = 0
  // Skills: up to 30 points
  score += Math.min(30, skillsCount * 3)
  // Summary: 15 points
  if (hasSummary) score += 15
  // Experience: 20 points
  if (hasExperience) score += 20
  // Education: 15 points
  if (hasEducation) score += 15
  // Projects: 10 points
  if (hasProjects) score += 10
  // Length: up to 10 points
  score += Math.min(10, Math.floor(textLength / 500))
  return Math.min(100, score)
}

// ---------- Main entry point ----------
export function analyzeResumeBuiltin(text: string, targetRole?: string): FallbackAnalysisResult {
  const allSkills = extractSkillsFromText(text)
  const technicalSkills = allSkills.filter((s) => !SOFT_SKILLS.has(s))
  const softSkills = allSkills.filter((s) => SOFT_SKILLS.has(s))
  const contact = extractContact(text)
  const education = extractEducation(text)
  const sections = extractSections(text)
  const yearsExp = estimateYearsExperience(text)
  const recommendedRoles = inferRoles(technicalSkills)

  // Build skill objects with proficiency heuristic
  const skillObjects = technicalSkills.map((name) => ({
    name,
    proficiency: 'intermediate' as const,
    evidence: `Mentioned in resume text`,
  }))
  const softSkillObjects = softSkills.map((name) => ({
    name,
    proficiency: 'intermediate' as const,
    evidence: `Mentioned in resume text`,
  }))

  // Missing skills for target role
  const missingSkills: string[] = []
  if (targetRole) {
    const roleKey = Object.keys(ROLE_SKILL_MAP).find(
      (k) => k.toLowerCase() === targetRole.toLowerCase(),
    )
    if (roleKey) {
      const requiredForRole = ROLE_SKILL_MAP[roleKey]
      const skillLower = new Set(technicalSkills.map((s) => s.toLowerCase()))
      for (const req of requiredForRole) {
        if (!skillLower.has(req.toLowerCase())) {
          missingSkills.push(req)
        }
      }
    }
  }

  // Resume score
  const resumeScore = calculateResumeScore(
    technicalSkills.length,
    !!sections.summary,
    !!sections.experience,
    !!sections.education,
    !!sections.projects,
    text.length,
  )

  // Improvement suggestions (rule-based)
  const suggestions: string[] = []
  if (!sections.summary) suggestions.push('Add a professional summary section at the top of your resume.')
  if (technicalSkills.length < 5) suggestions.push('List more technical skills — aim for at least 8-10 relevant skills.')
  if (!sections.projects) suggestions.push('Add a projects section to showcase hands-on work.')
  if (!sections.experience) suggestions.push('Add a work experience section, even for internships or academic projects.')
  if (text.length < 1000) suggestions.push('Your resume is quite short — add more detail about your experience and achievements.')
  if (missingSkills.length > 0) suggestions.push(`For the "${targetRole}" role, consider learning: ${missingSkills.slice(0, 5).join(', ')}.`)
  if (suggestions.length === 0) suggestions.push('Your resume looks well-structured. Consider tailoring it to specific job postings for best results.')
  suggestions.push('Note: These suggestions are from the built-in fallback analyzer. Configure the Z.ai LLM (.z-ai-config) or start the Python model service for deeper AI analysis.')

  // Summary
  const summaryParts: string[] = []
  if (contact.name) summaryParts.push(contact.name)
  if (recommendedRoles.length > 0) summaryParts.push(`likely a ${recommendedRoles[0]}`)
  summaryParts.push(`with ${technicalSkills.length} technical skills detected`)
  if (yearsExp > 0) summaryParts.push(`and ~${yearsExp} years of experience`)
  const summary = summaryParts.join(' ') + '. ' +
    `Predicted roles: ${recommendedRoles.join(', ') || 'unknown'}. ` +
    `Resume score: ${resumeScore}/100. ` +
    `(Analysis by built-in fallback — LLM and Python model were unavailable.)`

  return {
    skills: skillObjects,
    technical_skills: skillObjects,
    soft_skills: softSkillObjects,
    summary,
    experience_years: yearsExp,
    education,
    work_experience: [],
    projects: [],
    certifications: [],
    keywords: technicalSkills.slice(0, 20),
    highlights: [
      `${technicalSkills.length} technical skills detected`,
      `${softSkills.length} soft skills detected`,
      `Resume score: ${resumeScore}/100`,
      ...(yearsExp > 0 ? [`${yearsExp} years of experience`] : []),
    ],
    recommended_roles: recommendedRoles,
    missing_skills: missingSkills,
    resume_score: resumeScore,
    improvement_suggestions: suggestions,
    _source: 'builtin-fallback',
  }
}
