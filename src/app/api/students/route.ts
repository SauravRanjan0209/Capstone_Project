import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// GET /api/students — list students (university sees own; industry/admin see all)
export async function GET(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const url = new URL(req.url)
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '50', 10), 200)

  let where: Record<string, unknown> = {}
  if (user.role === 'university' && user.university) {
    where = { universityId: user.university.id }
  } else if (user.role === 'industry') {
    // Industry sees all (matching is across the network)
    where = {}
  } else if (user.role === 'admin') {
    where = {}
  } else if (user.role === 'student' && user.student) {
    where = { id: user.student.id }
  } else {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const students = await db.student.findMany({
    where,
    include: {
      university: true,
      department: true,
      skills: { include: { skill: true } },
      _count: { select: { applications: true, placements: true } },
    },
    take: limit,
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ students })
}
