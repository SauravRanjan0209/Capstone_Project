import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'
import { readFile } from 'fs/promises'
import path from 'path'

// GET /api/resumes/[id]/download — stream the original uploaded file
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await ctx.params

  const resume = await db.resume.findUnique({ where: { id } })
  if (!resume) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Authorisation: student can download own; admin can download any
  if (user.role === 'student' && resume.studentId !== user.student?.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  if (!resume.filePath) {
    // Pasted-text resume — return the extracted text as a .txt download
    const text = resume.extractedText || ''
    return new NextResponse(text, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${resume.fileName}"`,
      },
    })
  }

  try {
    const buffer = await readFile(path.resolve(resume.filePath))
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': resume.fileType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${resume.fileName}"`,
        'Content-Length': String(buffer.length),
      },
    })
  } catch (e) {
    if (resume.extractedText) {
      return new NextResponse(resume.extractedText, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Disposition': `attachment; filename="${resume.fileName}.txt"`,
        },
      })
    }
    console.error('[resumes/download] error', e)
    return NextResponse.json({ error: 'File not found on disk' }, { status: 404 })
  }
}
