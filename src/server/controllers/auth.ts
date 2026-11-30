// ============================================================================
// Auth controller — registration with email verification, verify, resend.
// MERN-style: pure functions returning plain objects; API routes wrap them.
// ============================================================================

import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import {
  generateVerificationToken, generateExpiry, isValidEmail, isValidPassword,
  sanitizeString, ApiError, VERIFICATION_TOKEN_HOURS,
} from '@/server/utils'
import { sendEmail, verificationEmailHtml, verificationEmailText } from '@/server/services/email'
import { z } from 'zod'

const RegisterSchema = z.object({
  fullName: z.string().min(2).max(150),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['student', 'university', 'industry', 'admin']),
  universityName: z.string().optional(),
  universityWebsite: z.string().optional(),
  universityAddress: z.string().optional(),
  companyName: z.string().optional(),
  companyIndustry: z.string().optional(),
  companyWebsite: z.string().optional(),
  companyLocation: z.string().optional(),
  designation: z.string().optional(),
})

export interface RegisterResult {
  ok: true
  userId: string
  role: string
  verificationSent: boolean
  devPreviewUrl?: string
}
export interface RegisterError {
  ok: false
  error: string
  statusCode: number
}

export async function registerUser(input: unknown, appUrl = ''): Promise<RegisterResult | RegisterError> {
  const parsed = RegisterSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Invalid input', statusCode: 400 }
  }
  const d = parsed.data
  const email = d.email.toLowerCase()
  if (!isValidEmail(email)) return { ok: false, error: 'Invalid email', statusCode: 400 }
  if (!isValidPassword(d.password)) return { ok: false, error: 'Password must be at least 6 characters', statusCode: 400 }

  const existing = await db.user.findUnique({ where: { email } })
  if (existing) return { ok: false, error: 'An account with this email already exists', statusCode: 409 }

  const passwordHash = await hashPassword(d.password)
  const token = generateVerificationToken()
  const expiry = generateExpiry(VERIFICATION_TOKEN_HOURS)

  const user = await db.user.create({
    data: {
      email,
      fullName: sanitizeString(d.fullName, 150),
      passwordHash,
      role: d.role,
      isActive: true,
      isEmailVerified: false,
      emailVerificationToken: token,
      emailVerificationExpires: expiry,
    },
  })

  // Create role-specific profile (same logic as before)
  if (d.role === 'university') {
    await db.university.create({
      data: {
        name: d.universityName || `${d.fullName} (University)`,
        email, website: d.universityWebsite, address: d.universityAddress, userId: user.id,
      },
    })
  } else if (d.role === 'industry') {
    const company = await db.company.create({
      data: {
        name: d.companyName || `${d.fullName} (Company)`,
        industry: d.companyIndustry, website: d.companyWebsite, location: d.companyLocation,
        isVerified: false,
      },
    })
    await db.industryUser.create({
      data: { userId: user.id, companyId: company.id, designation: d.designation || 'Recruiter' },
    })
  } else if (d.role === 'student') {
    let defaultUni = await db.university.findFirst({ where: { name: 'National Institute of Technology, Surat' } })
    if (!defaultUni) defaultUni = await db.university.create({ data: { name: 'National Institute of Technology, Surat' } })
    const defaultDept = await db.department.findFirst({
      where: { universityId: defaultUni.id, name: 'Computer Engineering' },
    }) || (await db.department.create({ data: { universityId: defaultUni.id, name: 'Computer Engineering' } }))
    await db.student.create({
      data: {
        userId: user.id, universityId: defaultUni.id, departmentId: defaultDept.id,
        degree: 'B.Tech', graduationYear: new Date().getFullYear() + 1,
      },
    })
  }

  // Audit-trail token record (item #4)
  await db.emailVerificationToken.create({
    data: { userId: user.id, token, expiresAt: expiry },
  })

  // Send verification email
  const base = appUrl || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const verifyUrl = `${base}/?verify=${token}`
  let verificationSent = false
  let devPreviewUrl: string | undefined
  try {
    const res = await sendEmail({
      to: email,
      subject: 'AcademiaConnect AI – Verify your email',
      text: verificationEmailText(d.fullName, verifyUrl),
      html: verificationEmailHtml(d.fullName, verifyUrl),
    })
    verificationSent = true
    if (res.dev) {
      // In dev mode, encode the verify URL so the frontend can show it
      devPreviewUrl = verifyUrl
    }
  } catch (e) {
    console.error('[email] failed to send verification email:', e)
  }

  return { ok: true, userId: user.id, role: user.role, verificationSent, devPreviewUrl }
}

// ---------- Verify email ----------
export async function verifyEmail(token: string): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  if (!token || typeof token !== 'string' || token.length < 16) {
    return { ok: false, error: 'Invalid verification token' }
  }
  const user = await db.user.findUnique({ where: { emailVerificationToken: token } })
  if (!user) return { ok: false, error: 'Invalid verification link' }

  if (user.isEmailVerified) {
    return { ok: true, email: user.email } // idempotent
  }

  const expiry = user.emailVerificationExpires
  if (!expiry || new Date(expiry).getTime() < Date.now()) {
    return { ok: false, error: 'Verification link has expired. Please request a new one.' }
  }

  await db.user.update({
    where: { id: user.id },
    data: { isEmailVerified: true, emailVerificationToken: null, emailVerificationExpires: null },
  })
  await db.emailVerificationToken.updateMany({
    where: { token },
    data: { usedAt: new Date() },
  })
  return { ok: true, email: user.email }
}

// ---------- Resend verification ----------
export async function resendVerification(email: string, appUrl = ''): Promise<{ ok: true; sent: boolean; devPreviewUrl?: string } | { ok: false; error: string }> {
  if (!isValidEmail(email)) return { ok: false, error: 'Invalid email' }
  const user = await db.user.findUnique({ where: { email: email.toLowerCase() } })
  if (!user) return { ok: false, error: 'No account found with that email' }
  if (user.isEmailVerified) return { ok: false, error: 'Email is already verified' }

  const token = generateVerificationToken()
  const expiry = generateExpiry(VERIFICATION_TOKEN_HOURS)
  await db.user.update({
    where: { id: user.id },
    data: { emailVerificationToken: token, emailVerificationExpires: expiry },
  })
  await db.emailVerificationToken.create({
    data: { userId: user.id, token, expiresAt: expiry },
  })

  const base = appUrl || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const verifyUrl = `${base}/?verify=${token}`
  let sent = false
  let devPreviewUrl: string | undefined
  try {
    const res = await sendEmail({
      to: user.email,
      subject: 'AcademiaConnect AI – Resend: Verify your email',
      text: verificationEmailText(user.fullName, verifyUrl),
      html: verificationEmailHtml(user.fullName, verifyUrl),
    })
    sent = true
    if (res.dev) devPreviewUrl = verifyUrl
  } catch (e) {
    console.error('[email] failed to resend verification:', e)
  }
  return { ok: true, sent, devPreviewUrl }
}
