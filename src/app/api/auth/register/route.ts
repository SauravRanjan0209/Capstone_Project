import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { z } from 'zod'

const RegisterSchema = z.object({
  fullName: z.string().min(2).max(150),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['student', 'university', 'industry', 'admin']),
  // Optional role-specific fields
  universityName: z.string().optional(),
  universityWebsite: z.string().optional(),
  universityAddress: z.string().optional(),
  companyName: z.string().optional(),
  companyIndustry: z.string().optional(),
  companyWebsite: z.string().optional(),
  companyLocation: z.string().optional(),
  designation: z.string().optional(),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = RegisterSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }
    const d = parsed.data
    const email = d.email.toLowerCase()
    const existing = await db.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 })
    }
    const passwordHash = await hashPassword(d.password)
    const user = await db.user.create({
      data: {
        email,
        fullName: d.fullName,
        passwordHash,
        role: d.role,
        isActive: true,
      },
    })

    // Create role-specific profile
    if (d.role === 'university') {
      await db.university.create({
        data: {
          name: d.universityName || `${d.fullName} (University)`,
          email,
          website: d.universityWebsite,
          address: d.universityAddress,
          userId: user.id,
        },
      })
    } else if (d.role === 'industry') {
      const company = await db.company.create({
        data: {
          name: d.companyName || `${d.fullName} (Company)`,
          industry: d.companyIndustry,
          website: d.companyWebsite,
          location: d.companyLocation,
          isVerified: false,
        },
      })
      await db.industryUser.create({
        data: {
          userId: user.id,
          companyId: company.id,
          designation: d.designation || 'Recruiter',
        },
      })
    } else if (d.role === 'student') {
      // Find or create a default university for the student to attach to
      let defaultUni = await db.university.findFirst({ where: { name: 'National Institute of Technology, Surat' } })
      if (!defaultUni) {
        defaultUni = await db.university.create({ data: { name: 'National Institute of Technology, Surat' } })
      }
      const defaultDept = await db.department.findFirst({
        where: { universityId: defaultUni.id, name: 'Computer Engineering' },
      }) || (await db.department.create({ data: { universityId: defaultUni.id, name: 'Computer Engineering' } }))
      await db.student.create({
        data: {
          userId: user.id,
          universityId: defaultUni.id,
          departmentId: defaultDept.id,
          degree: 'B.Tech',
          graduationYear: new Date().getFullYear() + 1,
        },
      })
    }

    return NextResponse.json({ ok: true, userId: user.id, role: user.role })
  } catch (e) {
    console.error('[register] error', e)
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 })
  }
}
