import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// GET /api/resumes — list current student's resumes
export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'student' || !user.student) {
    return NextResponse.json({ error: 'Student role required' }, { status: 403 })
  }
  const resumes = await db.resume.findMany({
    where: { studentId: user.student.id },
    orderBy: { uploadedAt: 'desc' },
  })
  return NextResponse.json({ resumes })
}

// POST /api/resumes — upload a resume file (multipart form) OR paste text
export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (user.role !== 'student' || !user.student) {
    return NextResponse.json({ error: 'Student role required' }, { status: 403 })
  }
  const ct = req.headers.get('content-type') || ''
  let fileName = `upload-${Date.now()}.txt`
  let fileType = 'text/plain'
  let text = ''
  let size = 0

  if (ct.includes('multipart/form-data')) {
    const form = await req.formData()
    const file = form.get('file')
    if (!(file instanceof File)) return NextResponse.json({ error: 'file required' }, { status: 400 })
    fileName = file.name
    fileType = file.type || 'application/octet-stream'
    size = file.size
    // Only accept text-like files for inline text extraction in this demo
    if (file.type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      text = await file.text()
    } else {
      // For PDF/docx we store file metadata only and request manual text entry via separate call
      text = `Resume file "${file.name}" uploaded. Note: text extraction for binary files (PDF/DOCX) requires the user to paste resume text in the resume analyzer.`
    }
  } else {
    const body = await req.json()
    text = body?.text || ''
    if (body?.fileName) fileName = body.fileName
    size = text.length
  }

  if (!text) return NextResponse.json({ error: 'Empty resume content' }, { status: 400 })

  const resume = await db.resume.create({
    data: {
      studentId: user.student.id,
      fileName,
      fileType,
      fileSize: size,
      extractedText: text.slice(0, 16000),
      analysisStatus: 'pending',
    },
  })
  return NextResponse.json({ resume })
}
