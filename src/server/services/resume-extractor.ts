// ============================================================================
// Resume extraction service — extracts plain text from PDF and DOCX files.
//
// PDF extraction strategy (in priority order):
//   1. `pdftotext` CLI (Poppler)  — most reliable; available on Linux/macOS
//   2. `unpdf` library             — pure-JS, serverless-friendly wrapper
//                                    around pdfjs-dist that handles worker
//                                    setup correctly. Works on Windows.
//   3. `pdf-parse` library         — last-resort fallback
//
// The `unpdf` library is the key fix for Windows environments where
// `pdftotext` is not installed and `pdf-parse` fails with
// "Setting up fake worker failed: Cannot find module ...pdf.mjs...js".
// ============================================================================

import { spawn } from 'child_process'
import { promises as fs } from 'fs'
import path from 'path'
import os from 'os'

export interface ExtractionResult {
  text: string
  pages?: number
  warnings: string[]
}

// ---------- pdftotext availability cache ----------
let _pdftotextAvailable: boolean | null = null
async function isPdftotextAvailable(): Promise<boolean> {
  if (_pdftotextAvailable !== null) return _pdftotextAvailable
  return new Promise((resolve) => {
    const proc = spawn('pdftotext', ['-v'], { stdio: 'ignore' })
    proc.on('error', () => { _pdftotextAvailable = false; resolve(false) })
    proc.on('exit', () => { _pdftotextAvailable = true; resolve(true) })
  })
}

// ---------- PDF extraction via pdftotext CLI (Linux/macOS) ----------
function extractPdfViaCli(buffer: Buffer): Promise<ExtractionResult> {
  return new Promise((resolve, reject) => {
    const tmpDir = os.tmpdir()
    const inFile = path.join(tmpDir, `resume-${Date.now()}-in.pdf`)
    const outFile = path.join(tmpDir, `resume-${Date.now()}-out.txt`)

    fs.writeFile(inFile, buffer).then(() => {
      const proc = spawn('pdftotext', ['-layout', '-enc', 'UTF-8', inFile, outFile], {
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      let stderr = ''
      proc.stderr?.on('data', (d) => { stderr += d.toString() })
      proc.on('error', (err) => {
        fs.unlink(inFile).catch(() => {})
        reject(new Error(`pdftotext spawn failed: ${err.message}`))
      })
      proc.on('exit', async (code) => {
        try {
          if (code !== 0) {
            reject(new Error(`pdftotext exited with code ${code}: ${stderr}`))
            return
          }
          const text = await fs.readFile(outFile, 'utf-8')
          const warnings: string[] = []
          if (!text || text.trim().length < 20) {
            warnings.push('Extracted very little text — PDF may be image-based (scanned).')
          }
          if (stderr.trim()) warnings.push(`pdftotext: ${stderr.trim().slice(0, 200)}`)
          resolve({ text, warnings })
        } catch (e) {
          reject(e instanceof Error ? e : new Error(String(e)))
        } finally {
          fs.unlink(inFile).catch(() => {})
          fs.unlink(outFile).catch(() => {})
        }
      })
    }).catch(reject)
  })
}

// ---------- PDF extraction via unpdf (pure-JS, works on Windows) ----------
async function extractPdfViaUnpdf(buffer: Buffer): Promise<ExtractionResult> {
  try {
    // unpdf is a serverless-friendly wrapper around pdfjs-dist that
    // handles the worker setup correctly for Node.js environments.
    const { extractText, getDocumentProxy } = await import('unpdf')

    const pdf = await getDocumentProxy(new Uint8Array(buffer))
    const result = await extractText(pdf, { mergePages: true })

    const text = result.text || ''
    const warnings: string[] = []
    if (!text || text.trim().length < 20) {
      warnings.push('Extracted very little text — PDF may be image-based (scanned).')
    }
    return {
      text,
      pages: result.totalPages,
      warnings,
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    throw new Error(`unpdf extraction failed: ${msg}`)
  }
}

// ---------- PDF extraction via pdf-parse (last-resort fallback) ----------
async function extractPdfViaPdfParse(buffer: Buffer): Promise<ExtractionResult> {
  try {
    const { PDFParse } = await import('pdf-parse')
    const parser = new PDFParse({ data: new Uint8Array(buffer) })
    const result = await parser.getText()
    await parser.destroy()
    const text = result?.text || ''
    const pages = result?.totalPages ?? (result?.pages?.length || 0)
    const warnings: string[] = []
    if (!text || text.trim().length < 20) {
      warnings.push('Extracted very little text — PDF may be image-based (scanned).')
    }
    return { text, pages, warnings }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    throw new Error(`pdf-parse library failed: ${msg}`)
  }
}

// ---------- Public: extractTextFromPdf ----------
export async function extractTextFromPdf(buffer: Buffer): Promise<ExtractionResult> {
  const errors: string[] = []

  // 1. Try pdftotext CLI (Linux/macOS — most reliable)
  if (await isPdftotextAvailable()) {
    try {
      return await extractPdfViaCli(buffer)
    } catch (cliErr) {
      const cliMsg = cliErr instanceof Error ? cliErr.message : String(cliErr)
      errors.push(`pdftotext CLI: ${cliMsg}`)
      // Fall through to unpdf
    }
  } else {
    errors.push('pdftotext CLI not available (not installed on this system)')
  }

  // 2. Try unpdf (pure-JS — works on Windows, Linux, macOS)
  try {
    return await extractPdfViaUnpdf(buffer)
  } catch (unpdfErr) {
    const unpdfMsg = unpdfErr instanceof Error ? unpdfErr.message : String(unpdfErr)
    errors.push(`unpdf: ${unpdfMsg}`)
    // Fall through to pdf-parse as last resort
  }

  // 3. Last resort: pdf-parse (may fail on Windows with worker error)
  try {
    return await extractPdfViaPdfParse(buffer)
  } catch (ppErr) {
    const ppMsg = ppErr instanceof Error ? ppErr.message : String(ppErr)
    errors.push(`pdf-parse: ${ppMsg}`)
  }

  // All methods failed
  throw new Error(
    `All PDF extraction methods failed:\n  - ${errors.join('\n  - ')}\n\n` +
    'To fix: install Poppler (pdftotext) on your system, or ensure the PDF is text-based (not scanned).'
  )
}

// ---------- DOCX extraction ----------
export async function extractTextFromDocx(buffer: Buffer): Promise<ExtractionResult> {
  try {
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ buffer })
    const warnings: string[] = []
    if (!result.value || result.value.trim().length < 20) {
      warnings.push('Extracted very little text from DOCX.')
    }
    if (result.messages && result.messages.length > 0) {
      result.messages.slice(0, 5).forEach((m) => warnings.push(`${m.type}: ${m.message}`))
    }
    return { text: result.value || '', warnings }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    throw new Error(`DOCX extraction failed: ${msg}`)
  }
}

// ---------- Dispatcher ----------
export async function extractTextFromFile(buffer: Buffer, ext: string): Promise<ExtractionResult> {
  switch (ext.toLowerCase()) {
    case 'pdf':
      return extractTextFromPdf(buffer)
    case 'docx':
      return extractTextFromDocx(buffer)
    case 'txt':
      return { text: buffer.toString('utf-8'), warnings: [] }
    default:
      throw new Error(`Unsupported file extension: ${ext}`)
  }
}
