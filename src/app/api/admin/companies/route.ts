import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/api-auth'

// GET /api/admin/companies — list all companies for verification
export async function GET() {
  const r = await requireAdmin()
  if ('error' in r) return r.error
  const companies = await db.company.findMany({
    include: {
      _count: { select: { opportunities: true, placements: true, industryUsers: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ companies })
}

// PATCH /api/admin/companies — verify / unverify
export async function PATCH(req: Request) {
  const r = await requireAdmin()
  if ('error' in r) return r.error
  const body = await req.json()
  const { id, isVerified } = body || {}
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  const company = await db.company.update({
    where: { id },
    data: { isVerified: Boolean(isVerified) },
  })
  return NextResponse.json({ company })
}
