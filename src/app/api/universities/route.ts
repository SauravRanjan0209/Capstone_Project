import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/universities — list all universities with their departments
// Public endpoint (used by the student profile editor)
export async function GET() {
  const universities = await db.university.findMany({
    include: {
      departments: {
        orderBy: { name: 'asc' },
      },
    },
    orderBy: { name: 'asc' },
  })
  return NextResponse.json({ universities })
}
