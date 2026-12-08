// Test the resume upload route with the Python model stopped.
// The LLM is still available in this sandbox, so this tests the
// "Python model down, LLM up" path. To test the "both down" path,
// we'd need to also remove /etc/.z-ai-config (which we can't).

import { readFileSync } from 'fs'

async function main() {
  // 1. Sign in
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

  // 2. Upload resume (Python model is stopped)
  const buffer = readFileSync('/tmp/test-resume.pdf')
  const form = new FormData()
  form.append('file', new Blob([buffer], { type: 'application/pdf' }), 'test-resume.pdf')
  form.append('addSkillsToProfile', 'false')
  form.append('targetRole', 'Full Stack Developer')

  const uploadRes = await fetch('http://localhost:3000/api/resumes/upload', {
    method: 'POST',
    headers: { cookie: sessionCookie },
    body: form,
  })
  const data = await uploadRes.json()
  console.log('Status:', uploadRes.status)
  console.log('ok:', data.ok)
  console.log('modelAvailable:', data.modelAvailable, '(should be false — Python model stopped)')
  console.log('llmAvailable:', data.llmAvailable, '(should be true — LLM config exists in sandbox)')
  console.log('_source:', data.analysis?._source)
  console.log('resume_score:', data.analysis?.resume_score)
  console.log('skills count:', data.analysis?.technical_skills?.length)
}
main().catch(console.error)
