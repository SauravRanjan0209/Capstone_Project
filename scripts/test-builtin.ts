import { analyzeResumeBuiltin } from '../src/lib/ai/builtin-analyzer'

const sampleResume = `Jane Doe
Software Engineer
Email: jane@example.com | Phone: +91 9876543210

SUMMARY
Full-stack developer with 3 years of experience in React, Node.js, and TypeScript.

TECHNICAL SKILLS
Languages: JavaScript, TypeScript, Python, Java, SQL
Frontend: React, Next.js, Tailwind CSS
Backend: Node.js, Express, REST APIs
Databases: PostgreSQL, MongoDB, Redis
Cloud: AWS, Docker, Kubernetes

EXPERIENCE
Software Engineer at TechCorp (2022-Present)
- Built 5+ microservices handling 1M+ requests/day
- Improved application performance by 30%

Junior Developer at StartupX (2021-2022)
- Developed customer-facing dashboard in React

EDUCATION
Bachelor of Science in Computer Science, IIT Delhi, 2021

PROJECTS
E-commerce Platform: React + Node.js + Stripe, 10K+ users.
Real-time Chat: WebSocket + Redis, 500+ concurrent users.

CERTIFICATIONS
AWS Certified Developer Associate (2023)`

const result = analyzeResumeBuiltin(sampleResume, 'Full Stack Developer')
console.log('=== Built-in Fallback Analyzer Results ===\n')
console.log('Source:', result._source)
console.log('Resume Score:', result.resume_score)
console.log('Experience Years:', result.experience_years)
console.log('Technical Skills:', result.technical_skills.map(s => s.name).join(', '))
console.log('Soft Skills:', result.soft_skills.map(s => s.name).join(', '))
console.log('Recommended Roles:', result.recommended_roles.join(', '))
console.log('Missing Skills (for Full Stack Developer):', result.missing_skills.join(', '))
console.log('Education:', result.education.map(e => e.degree).join('; '))
console.log('\nSummary:', result.summary)
console.log('\nImprovement Suggestions:')
result.improvement_suggestions.forEach((s, i) => console.log(`  ${i+1}. ${s}`))
