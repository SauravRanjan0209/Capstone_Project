import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// GET /api/opportunities/[id]
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const opp = await db.opportunity.findUnique({
    where: { id },
    include: {
      company: true,
      opportunitySkills: { include: { skill: true } },
      _count: { select: { applications: true } },
    },
  })
  if (!opp) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ opportunity: opp })
}

// PATCH /api/opportunities/[id] — industry updates own opportunity
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  const opp = await db.opportunity.findUnique({ where: { id } })
  if (!opp) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (user.role !== 'industry' || user.industryUser?.companyId !== opp.companyId) {
    if (user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const body = await req.json()
  const allowed = ['title', 'opportunityType', 'description', 'location', 'workMode', 'minimumCgpa', 'vacancies', 'stipend', 'salaryMin', 'salaryMax', 'applicationDeadline', 'status']
  const data: Record<string, unknown> = {}
  for (const k of allowed) {
    if (body[k] !== undefined) {
      data[k] = ['minimumCgpa', 'vacancies', 'stipend', 'salaryMin', 'salaryMax'].includes(k) && body[k] !== null
        ? Number(body[k])
        : body[k]
    }
  }
  const updated = await db.opportunity.update({ where: { id }, data })
  return NextResponse.json({ opportunity: updated })
}

// DELETE /api/opportunities/[id]
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  const opp = await db.opportunity.findUnique({ where: { id } })
  if (!opp) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (user.role !== 'industry' || user.industryUser?.companyId !== opp.companyId) {
    if (user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  await db.opportunity.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
