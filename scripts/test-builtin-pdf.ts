import { readFileSync } from 'fs'
import { extractTextFromFile } from '../src/server/services/resume-extractor'
import { analyzeResumeBuiltin } from '../src/lib/ai/builtin-analyzer'

async function main() {
  const buffer = readFileSync('/tmp/test-resume.pdf')
  const extraction = await extractTextFromFile(buffer, 'pdf')
  console.log('Extracted text length:', extraction.text.length)
  console.log('--- Running built-in analyzer on extracted text ---')
  const result = analyzeResumeBuiltin(extraction.text, 'Full Stack Developer')
  console.log('Source:', result._source)
  console.log('Resume Score:', result.resume_score)
  console.log('Skills:', result.technical_skills.map(s => s.name).join(', '))
  console.log('Recommended Roles:', result.recommended_roles.join(', '))
  console.log('Experience Years:', result.experience_years)
  console.log('Missing Skills:', result.missing_skills.join(', ') || '(none)')
}
main().catch(console.error)
