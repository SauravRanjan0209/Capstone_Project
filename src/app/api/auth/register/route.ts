import { NextResponse } from 'next/server'
import { registerUser } from '@/server/controllers/auth'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    // Determine app URL for the verification link (best-effort)
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin
    const result = await registerUser(body, appUrl)
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.statusCode })
    }
    return NextResponse.json({
      ok: true,
      userId: result.userId,
      role: result.role,
      verificationSent: result.verificationSent,
      devPreviewUrl: result.devPreviewUrl,
      message: result.verificationSent
        ? 'Account created. Check your email for a verification link.'
        : 'Account created, but we could not send the verification email. Please use the resend option.',
    })
  } catch (e) {
    console.error('[register] error', e)
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 })
  }
}
