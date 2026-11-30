// ============================================================================
// Resume extraction service — extracts plain text from PDF and DOCX files.
// PDF: uses `pdftotext` CLI (Poppler) — the gold standard for server-side
//      PDF text extraction. Falls back to pdf-parse (pdfjs-dist) if the CLI
//      is unavailable.
// DOCX: uses mammoth.
// TXT: utf-8 read.
// ============================================================================

import { spawn } from 'child_process'
import { PDFParse } from 'pdf-parse'
import mammoth from 'mammoth'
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

// ---------- PDF extraction via pdftotext CLI ----------
function extractPdfViaCli(buffer: Buffer): Promise<ExtractionResult> {
  return new Promise((resolve, reject) => {
    const tmpDir = os.tmpdir()
    const inFile = path.join(tmpDir, `resume-${Date.now()}-in.pdf`)
    const outFile = path.join(tmpDir, `resume-${Date.now()}-out.txt`)

    fs.writeFile(inFile, buffer).then(() => {
      // -layout: preserve layout; -enc UTF-8: ensure unicode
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

// ---------- PDF extraction via pdf-parse (fallback) ----------
async function extractPdfViaLibrary(buffer: Buffer): Promise<ExtractionResult> {
  try {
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
  // Try pdftotext CLI first (most reliable in Node.js server environments)
  if (await isPdftotextAvailable()) {
    try {
      return await extractPdfViaCli(buffer)
    } catch (cliErr) {
      // Fall through to library if CLI fails on a specific PDF
      const cliMsg = cliErr instanceof Error ? cliErr.message : String(cliErr)
      // Try the library as a fallback
      try {
        const libResult = await extractPdfViaLibrary(buffer)
        return {
          ...libResult,
          warnings: [...libResult.warnings, `pdftotext CLI failed (${cliMsg.slice(0, 100)}); used pdf-parse library fallback.`],
        }
      } catch (libErr) {
        const libMsg = libErr instanceof Error ? libErr.message : String(libErr)
        throw new Error(`PDF extraction failed. CLI: ${cliMsg}. Library: ${libMsg}`)
      }
    }
  }
  // No CLI available — use library only
  return extractPdfViaLibrary(buffer)
}

// ---------- DOCX extraction ----------
export async function extractTextFromDocx(buffer: Buffer): Promise<ExtractionResult> {
  try {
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
