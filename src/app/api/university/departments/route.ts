import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireUniversity } from '@/lib/api-auth'

// GET /api/university/departments
export async function GET() {
  const r = await requireUniversity()
  if ('error' in r) return r.error
  const { user } = r
  const departments = await db.department.findMany({
    where: { universityId: user.university!.id },
    include: {
      courses: { include: { subjects: true } },
      _count: { select: { students: true } },
    },
    orderBy: { name: 'asc' },
  })
  return NextResponse.json({ departments })
}

export async function POST(req: Request) {
  const r = await requireUniversity()
  if ('error' in r) return r.error
  const { user } = r
  const body = await req.json()
  const { name } = body || {}
  if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })
  const dept = await db.department.upsert({
    where: { universityId_name: { universityId: user.university!.id, name } },
    update: {},
    create: { universityId: user.university!.id, name },
  })
  return NextResponse.json({ department: dept })
}
