import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/api-auth'

// GET /api/admin/placements
export async function GET() {
  const r = await requireAdmin()
  if ('error' in r) return r.error
  const placements = await db.placement.findMany({
    include: {
      student: { include: { university: true, department: true } },
      company: true,
      opportunity: true,
    },
    orderBy: { placementDate: 'desc' },
  })
  return NextResponse.json({ placements })
}

export async function POST(req: Request) {
  const r = await requireAdmin()
  if ('error' in r) return r.error
  const body = await req.json()
  const { studentId, companyId, opportunityId, packageAmount, placementDate } = body || {}
  if (!studentId || !companyId) {
    return NextResponse.json({ error: 'studentId and companyId required' }, { status: 400 })
  }
  const placement = await db.placement.create({
    data: {
      studentId,
      companyId,
      opportunityId: opportunityId || null,
      packageAmount: packageAmount ? Number(packageAmount) : null,
      placementDate: placementDate || new Date().toISOString().slice(0, 10),
    },
  })
  return NextResponse.json({ placement })
}

export async function DELETE(req: Request) {
  const r = await requireAdmin()
  if ('error' in r) return r.error
  const url = new URL(req.url)
  const id = url.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  await db.placement.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
