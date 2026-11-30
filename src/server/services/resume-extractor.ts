// ============================================================================
// Resume extraction service — extracts plain text from PDF and DOCX files.
// Uses pdf-parse (v2 class API) for PDFs and mammoth for DOCX.
// ============================================================================

import { PDFParse } from 'pdf-parse'
import mammoth from 'mammoth'

export interface ExtractionResult {
  text: string
  pages?: number
  info?: Record<string, unknown>
  warnings: string[]
}

export async function extractTextFromPdf(buffer: Buffer): Promise<ExtractionResult> {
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
    throw new Error(`PDF extraction failed: ${msg}`)
  }
}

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
