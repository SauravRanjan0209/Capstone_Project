import { NextResponse } from 'next/server'
import { verifyEmail } from '@/server/controllers/auth'

// GET /api/auth/verify-email?token=...
// POST /api/auth/verify-email  body { token }
export async function GET(req: Request) {
  const url = new URL(req.url)
  const token = url.searchParams.get('token')
  if (!token) return NextResponse.json({ error: 'Missing token' }, { status: 400 })
  const result = await verifyEmail(token)
  if (!result.ok) {
    return NextResponse.json({ error: result.error, ok: false }, { status: 400 })
  }
  return NextResponse.json({ ok: true, email: result.email, message: 'Email verified successfully' })
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const token = body?.token
  if (!token) return NextResponse.json({ error: 'Missing token' }, { status: 400 })
  const result = await verifyEmail(token)
  if (!result.ok) {
    return NextResponse.json({ error: result.error, ok: false }, { status: 400 })
  }
  return NextResponse.json({ ok: true, email: result.email, message: 'Email verified successfully' })
}
