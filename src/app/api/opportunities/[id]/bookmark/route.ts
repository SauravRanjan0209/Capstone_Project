import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// POST /api/opportunities/[id]/bookmark — save (bookmark) an opportunity
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  const opp = await db.opportunity.findUnique({ where: { id } })
  if (!opp) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  // Upsert (idempotent bookmark)
  const saved = await db.savedOpportunity.upsert({
    where: { userId_opportunityId: { userId: user.id, opportunityId: id } },
    update: {},
    create: { userId: user.id, opportunityId: id },
  })
  return NextResponse.json({ ok: true, saved })
}

// DELETE /api/opportunities/[id]/bookmark — remove bookmark
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  await db.savedOpportunity.deleteMany({
    where: { userId: user.id, opportunityId: id },
  })
  return NextResponse.json({ ok: true })
}
