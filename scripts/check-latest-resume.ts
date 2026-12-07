import { db } from '../src/lib/db'
async function main() {
  const r = await db.resume.findFirst({ orderBy: { uploadedAt: 'desc' } })
  if (!r) { console.log('no resume'); return }
  console.log('fileName:', r.fileName)
  console.log('analysisStatus:', r.analysisStatus)
  const a = JSON.parse(r.analysisResult || '{}')
  console.log('Has model_prediction:', !!a.model_prediction)
  if (a.model_prediction) {
    console.log('  predicted_role:', a.model_prediction.predicted_role)
    console.log('  role_confidence:', a.model_prediction.role_confidence)
    console.log('  predicted_level:', a.model_prediction.predicted_level)
    console.log('  level_confidence:', a.model_prediction.level_confidence)
    console.log('  years_experience:', a.model_prediction.years_experience)
    console.log('  model_extracted_skills_count:', a.model_prediction.model_extracted_skills?.length)
    console.log('  contact:', a.model_prediction.contact)
  }
  console.log('LLM skills count:', a.technical_skills?.length)
  console.log('resume_score:', a.resume_score)
}
main().then(() => db.$disconnect())
