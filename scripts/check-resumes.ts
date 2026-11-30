import { db } from '../src/lib/db'
async function main() {
  const resumes = await db.resume.findMany({
    orderBy: { uploadedAt: 'desc' },
    take: 10,
    include: { student: { include: { user: true } } },
  })
  for (const r of resumes) {
    console.log({
      id: r.id,
      fileName: r.fileName,
      fileExtension: r.fileExtension,
      fileType: r.fileType,
      fileSize: r.fileSize,
      filePath: r.filePath,
      analysisStatus: r.analysisStatus,
      extractedTextLen: r.extractedText?.length || 0,
      student: r.student.user.email,
      uploadedAt: r.uploadedAt,
    })
  }
}
main().then(() => db.$disconnect())
