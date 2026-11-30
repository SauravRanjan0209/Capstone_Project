// ============================================================================
// MERN-style backend utilities — tokens, errors, validation
// Pure functions, no Next.js dependencies. Mirrors an Express backend.
// ============================================================================

import crypto from 'crypto'

// ---------- Token generation ----------
export function generateToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex')
}

export function generateVerificationToken(): string {
  // 32-byte hex token (64 chars). Stored hashed would be even better.
  return generateToken(32)
}

export function generateExpiry(hours = 24): Date {
  const d = new Date()
  d.setHours(d.getHours() + hours)
  return d
}

export function isExpired(date: Date | null | undefined): boolean {
  if (!date) return true
  return new Date(date).getTime() < Date.now()
}

// ---------- Standard API error ----------
export class ApiError extends Error {
  statusCode: number
  details?: unknown
  constructor(statusCode: number, message: string, details?: unknown) {
    super(message)
    this.statusCode = statusCode
    this.details = details
  }
  static badRequest(msg: string, details?: unknown) { return new ApiError(400, msg, details) }
  static unauthorized(msg = 'Unauthorized') { return new ApiError(401, msg) }
  static forbidden(msg = 'Forbidden') { return new ApiError(403, msg) }
  static notFound(msg = 'Not found') { return new ApiError(404, msg) }
  static conflict(msg: string) { return new ApiError(409, msg) }
  static internal(msg = 'Internal server error') { return new ApiError(500, msg) }
}

// ---------- Validation helpers ----------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(email: string): boolean {
  return typeof email === 'string' && EMAIL_RE.test(email) && email.length <= 254
}

export function isValidPassword(password: string): boolean {
  return typeof password === 'string' && password.length >= 6 && password.length <= 200
}

export function sanitizeString(s: unknown, maxLen = 5000): string {
  if (typeof s !== 'string') return ''
  // Strip null bytes & trim. Light sanitization — full HTML escaping is the
  // frontend's responsibility on render. We rely on Prisma parameterisation
  // for SQL-injection safety.
  return s.replace(/\0/g, '').trim().slice(0, maxLen)
}

// ---------- File validation (for resume uploads) ----------
export const ALLOWED_RESUME_MIME = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]
export const ALLOWED_RESUME_EXT = ['pdf', 'docx', 'txt']
export const MAX_RESUME_SIZE = 5 * 1024 * 1024 // 5 MB

export function validateResumeFile(file: File): { ok: true; ext: string } | { ok: false; error: string } {
  if (!file) return { ok: false, error: 'No file provided' }
  if (file.size === 0) return { ok: false, error: 'File is empty' }
  if (file.size > MAX_RESUME_SIZE) {
    return { ok: false, error: `File too large (max ${Math.round(MAX_RESUME_SIZE / 1024 / 1024)} MB)` }
  }
  const name = file.name.toLowerCase()
  const ext = name.split('.').pop() || ''
  if (!ALLOWED_RESUME_EXT.includes(ext)) {
    return { ok: false, error: `Unsupported file type ".${ext}". Allowed: ${ALLOWED_RESUME_EXT.join(', ')}` }
  }
  // Some browsers send generic MIME types — also accept by extension
  if (file.type && !ALLOWED_RESUME_MIME.includes(file.type) && !ALLOWED_RESUME_EXT.includes(ext)) {
    return { ok: false, error: `Unsupported MIME type ${file.type}` }
  }
  return { ok: true, ext }
}

// ---------- Constants ----------
export const VERIFICATION_TOKEN_HOURS = 24
