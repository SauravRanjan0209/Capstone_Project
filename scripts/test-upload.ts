import { readFileSync } from 'fs'

async function main() {
  // 1. Get CSRF token
  const csrfRes = await fetch('http://localhost:3000/api/auth/csrf')
  const { csrfToken } = await csrfRes.json() as { csrfToken: string }
  const cookies = csrfRes.headers.get('set-cookie') || ''

  // 2. Sign in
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

  // 3. Upload resume
  const buffer = readFileSync('/tmp/test-resume.pdf')
  const form = new FormData()
  form.append('file', new Blob([buffer], { type: 'application/pdf' }), 'test-resume.pdf')
  form.append('targetRole', 'Full Stack Developer')
  form.append('addSkillsToProfile', 'false')

  const uploadRes = await fetch('http://localhost:3000/api/resumes/upload', {
    method: 'POST',
    headers: { cookie: sessionCookie },
    body: form,
  })
  const data = await uploadRes.json()
  console.log('Status:', uploadRes.status)
  console.log('ok:', data.ok)
  console.log('modelAvailable:', data.modelAvailable)
  console.log('modelPrediction:', JSON.stringify(data.modelPrediction, null, 2))
  console.log('LLM technical_skills count:', data.analysis?.technical_skills?.length)
  console.log('LLM resume_score:', data.analysis?.resume_score)
}
main().catch(console.error)
