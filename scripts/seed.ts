import { db } from '../src/lib/db'
import { hashPassword } from '../src/lib/auth'

async function main() {
  console.log('🌱 Seeding AcademiaConnect AI database...')

  // ---------- Skills dictionary ----------
  const skills = [
    'Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'Go', 'Rust', 'SQL',
    'React', 'Next.js', 'Node.js', 'Express', 'Vue', 'Angular',
    'Machine Learning', 'Deep Learning', 'NLP', 'Computer Vision', 'Data Analysis',
    'Pandas', 'NumPy', 'scikit-learn', 'TensorFlow', 'PyTorch', 'Power BI', 'Tableau',
    'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'CI/CD', 'Linux', 'Terraform',
    'HTML', 'CSS', 'Tailwind CSS', 'REST APIs', 'GraphQL', 'MongoDB', 'PostgreSQL', 'Redis',
    'Communication', 'Leadership', 'Project Management', 'Agile', 'Product Management',
    'UI/UX Design', 'Figma', 'Critical Thinking', 'Teamwork',
    'Finance', 'Marketing', 'Cybersecurity', 'Blockchain', 'Statistics', 'Cloud Security',
  ]
  const skillRecords = []
  for (const name of skills) {
    const cat = categorize(name)
    const s = await db.skill.upsert({
      where: { skillName: name },
      update: {},
      create: { skillName: name, category: cat, description: `${name} skill` },
    })
    skillRecords.push(s)
  }
  const skillIdByName = new Map(skillRecords.map((s) => [s.skillName, s.id]))
  console.log(`  ✓ ${skillRecords.length} skills seeded`)

  // ---------- Universities ----------
  const unis = [
    { name: 'National Institute of Technology, Surat', email: 'info@nit-surat.ac.in', website: 'https://nit-surat.ac.in', address: 'Surat, Gujarat' },
    { name: 'Delhi Technological University', email: 'info@dtu.ac.in', website: 'https://dtu.ac.in', address: 'Delhi' },
    { name: 'Vellore Institute of Technology', email: 'info@vit.ac.in', website: 'https://vit.ac.in', address: 'Vellore, Tamil Nadu' },
  ]
  const uniRecords = []
  for (const u of unis) {
    const passwordHash = await hashPassword('uni12345')
    const user = await db.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        fullName: `${u.name} Admin`,
        passwordHash,
        role: 'university',
        isActive: true,
      },
    })
    const uni = await db.university.upsert({
      where: { userId: user.id },
      update: {},
      create: { ...u, userId: user.id },
    })
    uniRecords.push(uni)
  }
  console.log(`  ✓ ${uniRecords.length} universities seeded`)

  // ---------- Departments ----------
  const deptNames = [
    'Computer Engineering', 'Information Technology',
    'Electronics & Communication', 'Mechanical Engineering',
    'Electrical Engineering', 'Data Science',
  ]
  const deptRecords = []
  for (const uni of uniRecords) {
    for (const name of deptNames) {
      const d = await db.department.upsert({
        where: { universityId_name: { universityId: uni.id, name } },
        update: {},
        create: { universityId: uni.id, name },
      })
      deptRecords.push(d)
    }
  }
  console.log(`  ✓ ${deptRecords.length} departments seeded`)

  // ---------- Courses ----------
  const courseTemplates = [
    { name: 'Bachelor of Technology', code: 'B.Tech', years: 4 },
    { name: 'Master of Computer Applications', code: 'MCA', years: 2 },
    { name: 'Master of Technology', code: 'M.Tech', years: 2 },
  ]
  const courseRecords = []
  for (const dept of deptRecords) {
    for (const c of courseTemplates) {
      const course = await db.course.create({
        data: {
          departmentId: dept.id,
          courseName: `${c.name} - ${dept.name}`,
          courseCode: `${c.code}-${dept.name.slice(0, 3).toUpperCase()}`,
          durationYears: c.years,
        },
      })
      courseRecords.push(course)
    }
  }
  console.log(`  ✓ ${courseRecords.length} courses seeded`)

  // ---------- Subjects ----------
  const subjectTemplates = [
    { name: 'Data Structures and Algorithms', code: 'CS301', sem: 3, syllabus: 'Arrays, linked lists, trees, graphs, sorting, searching, complexity analysis, dynamic programming, greedy algorithms.', outcomes: 'Analyse algorithm complexity; implement core data structures.' },
    { name: 'Database Management Systems', code: 'CS302', sem: 3, syllabus: 'Relational model, SQL, normalization, transactions, indexing, NoSQL, query optimization.', outcomes: 'Design normalized schemas; write complex SQL; tune queries.' },
    { name: 'Operating Systems', code: 'CS303', sem: 4, syllabus: 'Processes, threads, scheduling, memory management, file systems, concurrency, deadlocks, Linux kernel basics.', outcomes: 'Explain OS primitives; write concurrent programs.' },
    { name: 'Computer Networks', code: 'CS304', sem: 4, syllabus: 'OSI/TCP-IP models, routing, switching, sockets, HTTP, DNS, security protocols.', outcomes: 'Analyse network traffic; build socket applications.' },
    { name: 'Machine Learning', code: 'CS401', sem: 5, syllabus: 'Supervised/unsupervised learning, regression, classification, clustering, neural networks, model evaluation, scikit-learn.', outcomes: 'Train and evaluate ML models on real data.' },
    { name: 'Web Development', code: 'CS402', sem: 5, syllabus: 'HTML, CSS, JavaScript, React, Node.js, REST APIs, databases, authentication, deployment.', outcomes: 'Build full-stack web applications end-to-end.' },
    { name: 'Cloud Computing', code: 'CS501', sem: 6, syllabus: 'Virtualization, AWS/Azure services, containers, Kubernetes, IaC, serverless, cost optimization.', outcomes: 'Deploy scalable cloud solutions.' },
    { name: 'Software Engineering', code: 'CS502', sem: 6, syllabus: 'SDLC, agile, requirements, design patterns, testing, CI/CD, project management.', outcomes: 'Plan and ship maintainable software.' },
    { name: 'Cybersecurity', code: 'CS503', sem: 7, syllabus: 'Cryptography, network security, OWASP, secure coding, ethical hacking, forensics.', outcomes: 'Identify and mitigate security risks.' },
    { name: 'Data Visualization', code: 'CS504', sem: 7, syllabus: 'Chart types, Tableau, Power BI, D3.js, storytelling with data, dashboards.', outcomes: 'Build insightful dashboards.' },
  ]
  const subjectRecords = []
  for (const course of courseRecords) {
    for (const s of subjectTemplates) {
      const sub = await db.subject.create({
        data: {
          courseId: course.id,
          subjectName: s.name,
          subjectCode: s.code,
          semester: s.sem,
          syllabusText: s.syllabus,
          learningOutcomes: s.outcomes,
        },
      })
      subjectRecords.push(sub)
    }
  }
  console.log(`  ✓ ${subjectRecords.length} subjects seeded`)

  // ---------- Subject -> Skill mappings (manual, useful baseline) ----------
  const subjectSkillMap: Record<string, string[]> = {
    'Data Structures and Algorithms': ['Python', 'Java', 'C++', 'Critical Thinking'],
    'Database Management Systems': ['SQL', 'PostgreSQL', 'MongoDB', 'Data Analysis'],
    'Operating Systems': ['Linux', 'C++', 'Docker'],
    'Computer Networks': ['Linux', 'Cybersecurity', 'REST APIs'],
    'Machine Learning': ['Python', 'Machine Learning', 'scikit-learn', 'TensorFlow', 'NumPy', 'Pandas', 'Statistics'],
    'Web Development': ['JavaScript', 'TypeScript', 'React', 'Node.js', 'HTML', 'CSS', 'Tailwind CSS', 'REST APIs', 'Next.js', 'MongoDB'],
    'Cloud Computing': ['AWS', 'Azure', 'Docker', 'Kubernetes', 'Terraform', 'Linux', 'CI/CD'],
    'Software Engineering': ['Project Management', 'Agile', 'Teamwork', 'Communication', 'Leadership'],
    'Cybersecurity': ['Cybersecurity', 'Linux', 'Cloud Security', 'Critical Thinking'],
    'Data Visualization': ['Tableau', 'Power BI', 'Data Analysis', 'Statistics'],
  }
  let mappings = 0
  for (const sub of subjectRecords) {
    const baseName = subjectTemplates.find((t) => t.name === sub.subjectName)?.name
    if (!baseName) continue
    const skillNames = subjectSkillMap[baseName] || []
    for (const sn of skillNames) {
      const sid = skillIdByName.get(sn)
      if (!sid) continue
      const coverage = (['basic', 'intermediate', 'advanced'] as const)[Math.floor(Math.random() * 3)]
      const score = coverage === 'advanced' ? 85 + Math.random() * 15 : coverage === 'intermediate' ? 60 + Math.random() * 20 : 40 + Math.random() * 20
      await db.subjectSkill.upsert({
        where: { subjectId_skillId: { subjectId: sub.id, skillId: sid } },
        update: {},
        create: { subjectId: sub.id, skillId: sid, coverageLevel: coverage, mappingScore: Math.round(score * 100) / 100 },
      })
      mappings++
    }
  }
  console.log(`  ✓ ${mappings} subject-skill mappings seeded`)

  // ---------- Companies ----------
  const companies = [
    { name: 'TechMahindra', industry: 'IT Services', website: 'https://techmahindra.com', location: 'Pune', description: 'Digital transformation, consulting and business re-engineering.' },
    { name: 'Infosys', industry: 'IT Services', website: 'https://infosys.com', location: 'Bengaluru', description: 'Global consulting and IT services leader.' },
    { name: 'Zoho Corporation', industry: 'SaaS', website: 'https://zoho.com', location: 'Chennai', description: 'Cloud-based business software suite.' },
    { name: 'Razorpay', industry: 'Fintech', website: 'https://razorpay.com', location: 'Bengaluru', description: 'Payment gateway and banking stack.' },
    { name: 'Swiggy', industry: 'Food Tech', website: 'https://swiggy.com', location: 'Bengaluru', description: 'On-demand food delivery and quick commerce.' },
    { name: 'Zomato', industry: 'Food Tech', website: 'https://zomato.com', location: 'Gurugram', description: 'Restaurant aggregator and food delivery.' },
    { name: 'TCS', industry: 'IT Services', website: 'https://tcs.com', location: 'Mumbai', description: 'IT services, consulting and business solutions.' },
    { name: 'PhonePe', industry: 'Fintech', website: 'https://phonepe.com', location: 'Bengaluru', description: 'UPI payments and digital wallet.' },
  ]
  const companyRecords = []
  for (const c of companies) {
    const verified = Math.random() > 0.35
    const co = await db.company.create({
      data: { ...c, isVerified: verified },
    })
    companyRecords.push(co)
  }
  console.log(`  ✓ ${companyRecords.length} companies seeded`)

  // ---------- Industry users (recruiters) ----------
  for (const co of companyRecords) {
    const email = `recruiter@${co.name.toLowerCase().replace(/[^a-z]/g, '')}.com`
    const passwordHash = await hashPassword('recruiter123')
    const user = await db.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        fullName: `Recruiter @ ${co.name}`,
        passwordHash,
        role: 'industry',
        isActive: true,
      },
    })
    await db.industryUser.create({
      data: { userId: user.id, companyId: co.id, designation: 'Talent Acquisition Lead', phone: '+91 90000 00000' },
    })
  }
  console.log(`  ✓ ${companyRecords.length} industry users seeded`)

  // ---------- Students ----------
  const firstNames = ['Aarav', 'Vivaan', 'Aditya', 'Ananya', 'Diya', 'Kabir', 'Aanya', 'Reyansh', 'Ishaan', 'Saanvi', 'Arjun', 'Myra', 'Vihaan', 'Anika', 'Krishna', 'Riya', 'Rohan', 'Pari', 'Sarthak', 'Nisha']
  const lastNames = ['Sharma', 'Verma', 'Patel', 'Iyer', 'Reddy', 'Nair', 'Joshi', 'Mehta', 'Kapoor', 'Singh', 'Das', 'Banerjee']
  const degrees = ['B.Tech', 'M.Tech', 'MCA']
  const studentUsers = []
  for (let i = 0; i < 24; i++) {
    const fn = firstNames[i % firstNames.length]
    const ln = lastNames[i % lastNames.length]
    const fullName = `${fn} ${ln}`
    const email = `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@student.ac.in`
    const passwordHash = await hashPassword('student123')
    const user = await db.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        fullName,
        passwordHash,
        role: 'student',
        isActive: true,
      },
    })
    studentUsers.push({ user, fullName, email })
  }
  console.log(`  ✓ ${studentUsers.length} student users seeded`)

  // Attach student profiles
  const studentRecords = []
  for (let i = 0; i < studentUsers.length; i++) {
    const { user } = studentUsers[i]
    const uni = uniRecords[i % uniRecords.length]
    const dept = deptRecords.find((d) => d.universityId === uni.id) || deptRecords[i % deptRecords.length]
    const degree = degrees[i % degrees.length]
    const gradYear = 2025 + (i % 3)
    const cgpa = 6.5 + Math.random() * 3.5
    const student = await db.student.create({
      data: {
        userId: user.id,
        universityId: uni.id,
        departmentId: dept.id,
        enrollmentNumber: `ENR${1000 + i}`,
        degree,
        graduationYear: gradYear,
        cgpa: Math.round(cgpa * 100) / 100,
        bio: `${studentUsers[i].fullName} is a ${degree} student passionate about technology and impact.`,
        phone: `+91 9${String(100000000 + i).slice(0, 9)}`,
        location: ['Bengaluru', 'Pune', 'Delhi', 'Chennai', 'Hyderabad', 'Mumbai'][i % 6],
      },
    })
    studentRecords.push(student)
  }
  console.log(`  ✓ ${studentRecords.length} student profiles seeded`)

  // ---------- Student skills (random subset) ----------
  const allSkills = Array.from(skillIdByName.entries())
  let studentSkillCount = 0
  for (const s of studentRecords) {
    const n = 4 + Math.floor(Math.random() * 5)
    const chosen = shuffle(allSkills).slice(0, n)
    for (const [, sid] of chosen) {
      const prof = (['beginner', 'intermediate', 'advanced', 'expert'] as const)[Math.floor(Math.random() * 4)]
      const conf = 50 + Math.random() * 50
      await db.studentSkill.create({
        data: {
          studentId: s.id,
          skillId: sid,
          proficiency: prof,
          confidenceScore: Math.round(conf * 100) / 100,
          verified: Math.random() > 0.6,
          source: Math.random() > 0.5 ? 'resume' : 'manual',
        },
      }).catch(() => null)
      studentSkillCount++
    }
  }
  console.log(`  ✓ ~${studentSkillCount} student-skill records seeded`)

  // ---------- Opportunities ----------
  const opportunityTemplates = [
    { title: 'Software Engineer Intern', type: 'internship', description: 'Join our platform team to build scalable backend services and delightful UI.', skills: ['JavaScript', 'Node.js', 'REST APIs', 'SQL', 'React'], minCgpa: 7.0, stipend: 25000, workMode: 'hybrid', location: 'Bengaluru' },
    { title: 'Frontend Developer Intern', type: 'internship', description: 'Build responsive React/Next.js dashboards used by millions.', skills: ['React', 'TypeScript', 'Tailwind CSS', 'CSS'], minCgpa: 7.0, stipend: 20000, workMode: 'remote', location: 'Remote' },
    { title: 'Machine Learning Intern', type: 'internship', description: 'Train and deploy ML models for fraud detection.', skills: ['Python', 'Machine Learning', 'scikit-learn', 'TensorFlow', 'Statistics'], minCgpa: 7.5, stipend: 35000, workMode: 'onsite', location: 'Bengaluru' },
    { title: 'Data Analyst Intern', type: 'internship', description: 'Build dashboards and run analyses on customer behaviour.', skills: ['Python', 'SQL', 'Tableau', 'Power BI', 'Data Analysis'], minCgpa: 7.0, stipend: 20000, workMode: 'remote', location: 'Remote' },
    { title: 'Cloud DevOps Intern', type: 'internship', description: 'Automate infrastructure with Terraform and Kubernetes.', skills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD'], minCgpa: 7.0, stipend: 30000, workMode: 'hybrid', location: 'Pune' },
    { title: 'Backend Engineer (FTE)', type: 'job', description: 'Design and operate high-throughput microservices.', skills: ['Node.js', 'TypeScript', 'PostgreSQL', 'Redis', 'REST APIs'], minCgpa: 7.5, salMin: 800000, salMax: 1400000, workMode: 'onsite', location: 'Bengaluru' },
    { title: 'Full Stack Engineer (FTE)', type: 'job', description: 'Own features end-to-end on our customer-facing platform.', skills: ['React', 'Next.js', 'Node.js', 'TypeScript', 'MongoDB'], minCgpa: 7.5, salMin: 1000000, salMax: 1800000, workMode: 'hybrid', location: 'Bengaluru' },
    { title: 'Data Scientist (FTE)', type: 'job', description: 'Productionize ML models; A/B test and measure impact.', skills: ['Python', 'Machine Learning', 'PyTorch', 'Statistics', 'SQL'], minCgpa: 8.0, salMin: 1200000, salMax: 2200000, workMode: 'onsite', location: 'Bengaluru' },
    { title: 'UI/UX Designer Intern', type: 'internship', description: 'Design clean, accessible interfaces for our mobile apps.', skills: ['UI/UX Design', 'Figma', 'Communication'], minCgpa: 6.5, stipend: 15000, workMode: 'remote', location: 'Remote' },
    { title: 'Cybersecurity Analyst Intern', type: 'internship', description: 'Help secure our cloud workloads and audit access.', skills: ['Cybersecurity', 'Linux', 'Cloud Security'], minCgpa: 7.0, stipend: 25000, workMode: 'onsite', location: 'Mumbai' },
  ]
  const oppRecords = []
  for (const co of companyRecords) {
    const numOpps = 2 + Math.floor(Math.random() * 2)
    const chosen = shuffle(opportunityTemplates).slice(0, numOpps)
    for (const t of chosen) {
      const deadline = new Date()
      deadline.setDate(deadline.getDate() + 14 + Math.floor(Math.random() * 45))
      const opp = await db.opportunity.create({
        data: {
          companyId: co.id,
          title: t.title,
          opportunityType: t.type,
          description: t.description,
          location: t.location,
          workMode: t.workMode,
          minimumCgpa: t.minCgpa,
          vacancies: 2 + Math.floor(Math.random() * 5),
          stipend: 'stipend' in t ? t.stipend : null,
          salaryMin: 'salMin' in t ? t.salMin : null,
          salaryMax: 'salMax' in t ? t.salMax : null,
          applicationDeadline: deadline.toISOString().slice(0, 10),
          status: 'published',
        },
      })
      for (const sn of t.skills) {
        const sid = skillIdByName.get(sn)
        if (!sid) continue
        await db.opportunitySkill.create({
          data: {
            opportunityId: opp.id,
            skillId: sid,
            importance: Math.random() > 0.3 ? 'required' : 'preferred',
            weight: 1 + Math.random(),
          },
        }).catch(() => null)
      }
      oppRecords.push(opp)
    }
  }
  console.log(`  ✓ ${oppRecords.length} opportunities seeded`)

  // ---------- Applications ----------
  let apps = 0
  for (const s of studentRecords) {
    const numApps = 1 + Math.floor(Math.random() * 3)
    const chosen = shuffle(oppRecords).slice(0, numApps)
    for (const opp of chosen) {
      const status = shuffle(['applied', 'shortlisted', 'interview', 'selected', 'rejected'])[0]
      try {
        await db.application.create({
          data: {
            studentId: s.id,
            opportunityId: opp.id,
            applicationStatus: status,
            matchScore: 50 + Math.random() * 50,
          },
        })
        apps++
      } catch {
        // unique constraint may collide; skip
      }
    }
  }
  console.log(`  ✓ ${apps} applications seeded`)

  // ---------- Placements ----------
  let placements = 0
  for (const s of studentRecords) {
    if (Math.random() > 0.4) continue
    const opp = oppRecords[Math.floor(Math.random() * oppRecords.length)]
    const pkg = 400000 + Math.random() * 1800000
    await db.placement.create({
      data: {
        studentId: s.id,
        companyId: opp.companyId,
        opportunityId: opp.id,
        packageAmount: Math.round(pkg),
        placementDate: new Date().toISOString().slice(0, 10),
      },
    }).catch(() => null)
    placements++
  }
  console.log(`  ✓ ${placements} placements seeded`)

  // ---------- Assessments ----------
  for (const s of studentRecords) {
    const num = 1 + Math.floor(Math.random() * 3)
    const chosen = shuffle(allSkills).slice(0, num)
    for (const [, sid] of chosen) {
      await db.assessment.create({
        data: {
          studentId: s.id,
          skillId: sid,
          score: Math.round((50 + Math.random() * 50) * 100) / 100,
          assessmentType: shuffle(['quiz', 'project', 'interview'])[0],
        },
      }).catch(() => null)
    }
  }
  console.log(`  ✓ assessments seeded`)

  // ---------- Skill demand history ----------
  const industries = ['IT Services', 'SaaS', 'Fintech', 'Food Tech']
  const trendSkills = ['Python', 'JavaScript', 'React', 'Machine Learning', 'AWS', 'Docker', 'Kubernetes', 'TypeScript', 'Node.js', 'SQL']
  let demandRecords = 0
  for (const sn of trendSkills) {
    const sid = skillIdByName.get(sn)
    if (!sid) continue
    for (const ind of industries) {
      let base = 40 + Math.floor(Math.random() * 60)
      for (let m = 5; m >= 0; m--) {
        const d = new Date()
        d.setMonth(d.getMonth() - m)
        const month = d.toISOString().slice(0, 7)
        base = Math.max(10, base + Math.floor((Math.random() - 0.4) * 20))
        await db.skillDemand.create({
          data: {
            skillId: sid,
            industry: ind,
            demandCount: base,
            observationMonth: month,
            source: 'synthetic-seed',
          },
        }).catch(() => null)
        demandRecords++
      }
    }
  }
  console.log(`  ✓ ${demandRecords} skill-demand observations seeded`)

  // ---------- Admin user ----------
  const adminHash = await hashPassword('admin123')
  await db.user.upsert({
    where: { email: 'admin@academiaconnect.ai' },
    update: {},
    create: {
      email: 'admin@academiaconnect.ai',
      fullName: 'Platform Administrator',
      passwordHash: adminHash,
      role: 'admin',
      isActive: true,
    },
  })
  console.log(`  ✓ admin user seeded`)

  console.log('\n📋 Demo credentials (password / username):')
  console.log('  Student     : aarav.sharma0@student.ac.in / student123')
  console.log('  University  : info@nit-surat.ac.in / uni12345')
  console.log('  Industry    : recruiter@techmahindra.com / recruiter123')
  console.log('  Admin       : admin@academiaconnect.ai / admin123')
}

function categorize(name: string): string {
  const ml = ['Machine Learning', 'Deep Learning', 'NLP', 'Computer Vision', 'scikit-learn', 'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Data Analysis', 'Statistics']
  const web = ['React', 'Next.js', 'Vue', 'Angular', 'HTML', 'CSS', 'Tailwind CSS', 'JavaScript', 'TypeScript', 'Node.js', 'Express', 'REST APIs', 'GraphQL', 'MongoDB', 'PostgreSQL', 'Redis']
  const cloud = ['AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'CI/CD', 'Terraform', 'Linux']
  const langs = ['Python', 'Java', 'C++', 'Go', 'Rust', 'SQL']
  const soft = ['Communication', 'Leadership', 'Project Management', 'Agile', 'Product Management', 'Critical Thinking', 'Teamwork']
  if (ml.includes(name)) return 'AI/Data'
  if (web.includes(name)) return 'Web'
  if (cloud.includes(name)) return 'Cloud/DevOps'
  if (langs.includes(name)) return 'Programming'
  if (soft.includes(name)) return 'Soft Skills'
  return 'Other'
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

main()
  .then(async () => {
    await db.$disconnect()
    console.log('\n✅ Seed complete.')
  })
  .catch(async (e) => {
    console.error('Seed error:', e)
    await db.$disconnect()
    process.exit(1)
  })
