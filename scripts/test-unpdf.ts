import { readFileSync } from 'fs'

async function main() {
  const buffer = readFileSync('/tmp/test-resume.pdf')
  console.log('PDF size:', buffer.length, 'bytes')

  // Test unpdf directly
  console.log('\n--- Testing unpdf ---')
  try {
    const { extractText, getDocumentProxy } = await import('unpdf')
    const pdf = await getDocumentProxy(new Uint8Array(buffer))
    const result = await extractText(pdf, { mergePages: true })
    console.log('unpdf SUCCESS!')
    console.log('Text length:', result.text.length)
    console.log('Total pages:', result.totalPages)
    console.log('Text preview (first 400 chars):')
    console.log(result.text.slice(0, 400))
  } catch (e) {
    console.error('unpdf FAILED:', e instanceof Error ? e.message : e)
  }
}
main()
