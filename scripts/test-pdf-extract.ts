import { readFileSync } from 'fs'
import { extractTextFromPdf, extractTextFromFile } from '../src/server/services/resume-extractor'

async function main() {
  const buffer = readFileSync('/tmp/test-resume.pdf')
  console.log('PDF size:', buffer.length, 'bytes')
  console.log('Extracting via new service...\n')
  try {
    const result = await extractTextFromPdf(buffer)
    console.log('SUCCESS!')
    console.log('Text length:', result.text.length)
    console.log('Warnings:', result.warnings)
    console.log('--- TEXT PREVIEW (first 800 chars) ---')
    console.log(result.text.slice(0, 800))
    console.log('--- END ---')
  } catch (e) {
    console.error('FAILED:', e instanceof Error ? e.message : e)
    console.error('stack:', e instanceof Error ? e.stack : '')
  }
}
main()
