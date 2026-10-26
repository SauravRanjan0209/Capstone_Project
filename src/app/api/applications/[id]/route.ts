import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// PATCH /api/applications/[id] — update status (industry/admin)
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  const app = await db.application.findUnique({
    where: { id },
    include: { opportunity: true },
  })
  if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const canManage =
    user.role === 'admin' ||
    (user.role === 'industry' && user.industryUser?.companyId === app.opportunity.companyId)
  const isOwner = user.role === 'student' && user.student?.id === app.studentId

  const body = await req.json()
  const { applicationStatus, matchScore, matchExplanation } = body || {}

  // Student can only withdraw their own application
  if (isOwner) {
    if (applicationStatus && applicationStatus === 'withdrawn') {
      const updated = await db.application.update({
        where: { id },
        data: { applicationStatus: 'withdrawn' },
      })
      return NextResponse.json({ application: updated })
    }
    return NextResponse.json({ error: 'Students can only withdraw' }, { status: 403 })
  }

  if (!canManage) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const updated = await db.application.update({
    where: { id },
    data: {
      ...(applicationStatus ? { applicationStatus } : {}),
      ...(matchScore !== undefined ? { matchScore: Number(matchScore) } : {}),
      ...(matchExplanation !== undefined ? { matchExplanation } : {}),
    },
  })

  // If selected → create a placement record
  if (applicationStatus === 'selected') {
    const opp = app.opportunity
    await db.placement.upsert({
      where: { id: 'placeholder' }, // never matches; we use create instead
      update: {},
      create: {
        studentId: app.studentId,
        companyId: opp.companyId,
        opportunityId: opp.id,
        packageAmount: opp.salaryMax || opp.salaryMin || opp.stipend || null,
        placementDate: new Date().toISOString().slice(0, 10),
      },
    }).catch(() => null)
  }

  return NextResponse.json({ application: updated })
}
