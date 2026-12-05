import { readFileSync } from 'fs'

async function main() {
  // 1. Get CSRF token + sign in
  const csrfRes = await fetch('http://localhost:3000/api/auth/csrf')
  const { csrfToken } = await csrfRes.json() as { csrfToken: string }
  const cookies = csrfRes.headers.get('set-cookie') || ''

  const signInRes = await fetch('http://localhost:3000/api/auth/callback/credentials', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', cookie: cookies },
    body: new URLSearchParams({
      email: 'aarav.sharma0@student.ac.in',
      password: 'student123',
      csrfToken,
      callbackUrl: 'http://localhost:3000/',
      json: 'true',
    }),
    redirect: 'manual',
  })
  const sessionCookie = (signInRes.headers.get('set-cookie') || '').split(',').map(c => c.split(';')[0]).join('; ')

  // 2. Upload resume
  const buffer = readFileSync('/tmp/test-resume.pdf')
  const form = new FormData()
  form.append('file', new Blob([buffer], { type: 'application/pdf' }), 'test-resume.pdf')
  form.append('addSkillsToProfile', 'false')

  const uploadRes = await fetch('http://localhost:3000/api/resumes/upload', {
    method: 'POST',
    headers: { cookie: sessionCookie },
    body: form,
  })
  const data = await uploadRes.json()
  console.log('Status:', uploadRes.status)
  console.log('ok:', data.ok)
  console.log('llmAvailable:', data.llmAvailable)
  console.log('modelAvailable:', data.modelAvailable)
  console.log('predicted_role:', data.modelPrediction?.predicted_role)
  console.log('role_confidence:', data.modelPrediction?.role_confidence)
  console.log('predicted_level:', data.modelPrediction?.predicted_level)
  console.log('skills count:', data.analysis?.technical_skills?.length)
  console.log('resume_score:', data.analysis?.resume_score)
  console.log('summary:', data.analysis?.summary?.slice(0, 200))
  console.log('improvement_suggestions:', data.analysis?.improvement_suggestions)
}
main().catch(console.error)
