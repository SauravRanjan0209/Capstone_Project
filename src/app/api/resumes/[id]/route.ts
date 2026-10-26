import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// DELETE /api/resumes/[id]
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params
  const resume = await db.resume.findUnique({ where: { id } })
  if (!resume) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (user.role === 'student' && resume.studentId !== user.student?.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  await db.resume.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
