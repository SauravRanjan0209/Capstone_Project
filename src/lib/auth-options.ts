import { db } from '@/lib/db'
import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { verifyPassword } from '@/lib/auth'

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt' },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null
        const user = await db.user.findUnique({
          where: { email: credentials.email.toLowerCase() },
          include: {
            student: { include: { university: true, department: true } },
            university: true,
            industryUser: { include: { company: true } },
          },
        })
        if (!user || !user.isActive) return null
        const ok = await verifyPassword(credentials.password, user.passwordHash)
        if (!ok) return null

        let profile: Record<string, unknown> | null = null
        if (user.role === 'student' && user.student) {
          profile = {
            studentId: user.student.id,
            universityId: user.student.universityId,
            departmentId: user.student.departmentId,
            degree: user.student.degree,
            graduationYear: user.student.graduationYear,
            cgpa: user.student.cgpa,
            universityName: user.student.university?.name,
          }
        } else if (user.role === 'university' && user.university) {
          profile = {
            universityId: user.university.id,
            universityName: user.university.name,
          }
        } else if (user.role === 'industry' && user.industryUser) {
          profile = {
            industryUserId: user.industryUser.id,
            companyId: user.industryUser.companyId,
            companyName: user.industryUser.company?.name,
            designation: user.industryUser.designation,
          }
        }

        return {
          id: user.id,
          email: user.email,
          name: user.fullName,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
          profile,
        } as unknown as {
          id: string
          email: string
          name: string
          role: string
          isEmailVerified: boolean
          profile: Record<string, unknown> | null
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as unknown as {
          id: string
          email: string
          name: string
          role: string
          isEmailVerified: boolean
          profile: Record<string, unknown> | null
        }
        token.id = u.id
        token.role = u.role
        token.profile = u.profile
        token.isEmailVerified = u.isEmailVerified
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        ;(session.user as { id?: string }).id = token.id as string
        ;(session.user as { role?: string }).role = token.role as string
        ;(session.user as { profile?: unknown }).profile = token.profile
        ;(session.user as { isEmailVerified?: boolean }).isEmailVerified = token.isEmailVerified as boolean
      }
      return session
    },
  },
  pages: {
    signIn: '/',
  },
  secret: process.env.NEXTAUTH_SECRET || 'academiaconnect-dev-secret-change-me-in-prod',
}

export type AppSession = {
  user: {
    id: string
    email: string
    name: string
    role: 'student' | 'university' | 'industry' | 'admin'
    profile: Record<string, unknown> | null
  }
}
