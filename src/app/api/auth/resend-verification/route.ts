import { NextResponse } from 'next/server'
import { resendVerification } from '@/server/controllers/auth'

// POST /api/auth/resend-verification  body { email }
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}))
    const email = body?.email
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 })
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin
    const result = await resendVerification(email, appUrl)
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }
    return NextResponse.json({
      ok: true,
      sent: result.sent,
      devPreviewUrl: result.devPreviewUrl,
      message: result.sent
        ? 'Verification email sent. Check your inbox.'
        : 'Could not send verification email. Please try again later.',
    })
  } catch (e) {
    console.error('[resend-verification] error', e)
    return NextResponse.json({ error: 'Failed to resend verification email' }, { status: 500 })
  }
}
