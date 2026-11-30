import { PDFParse } from 'pdf-parse'

async function main() {
  // Try to find any uploaded PDF
  const fs = await import('fs/promises')
  const path = await import('path')
  const resumesDir = path.join(process.cwd(), 'uploads', 'resumes')
  let pdfFile: string | null = null
  try {
    const studentDirs = await fs.readdir(resumesDir)
    for (const sd of studentDirs) {
      const files = await fs.readdir(path.join(resumesDir, sd))
      const pdf = files.find(f => f.toLowerCase().endsWith('.pdf'))
      if (pdf) { pdfFile = path.join(resumesDir, sd, pdf); break }
    }
  } catch {}
  if (!pdfFile) {
    console.log('No PDF found in uploads. Creating a small test PDF via echo...')
    return
  }
  console.log('Testing PDF:', pdfFile)
  const buffer = await fs.readFile(pdfFile)
  console.log('Buffer size:', buffer.length, 'bytes')
  try {
    const parser = new PDFParse({ data: new Uint8Array(buffer) })
    const result = await parser.getText()
    await parser.destroy()
    console.log('SUCCESS')
    console.log('text length:', result.text.length)
    console.log('text preview:', result.text.slice(0, 200))
  } catch (e) {
    console.error('FAILED:', e instanceof Error ? e.message : e)
    console.error('stack:', e instanceof Error ? e.stack : '')
  }
}
main()
