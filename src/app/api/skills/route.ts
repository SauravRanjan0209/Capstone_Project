import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// GET /api/skills — list all skills (optionally filtered by category)
export async function GET(req: Request) {
  const url = new URL(req.url)
  const category = url.searchParams.get('category')
  const q = url.searchParams.get('q')
  const skills = await db.skill.findMany({
    where: {
      ...(category ? { category } : {}),
      ...(q ? { skillName: { contains: q } } : {}),
    },
    orderBy: { skillName: 'asc' },
  })
  return NextResponse.json({ skills })
}

// POST /api/skills — create a new skill (university/admin)
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'university' && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const body = await req.json()
  const { skillName, category, description } = body || {}
  if (!skillName || typeof skillName !== 'string') {
    return NextResponse.json({ error: 'skillName required' }, { status: 400 })
  }
  try {
    const skill = await db.skill.create({
      data: { skillName, category, description },
    })
    return NextResponse.json({ skill })
  } catch {
    const existing = await db.skill.findUnique({ where: { skillName } })
    if (existing) return NextResponse.json({ skill: existing })
    return NextResponse.json({ error: 'Could not create skill' }, { status: 500 })
  }
}
