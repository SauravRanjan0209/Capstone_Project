// ============================================================================
// Email service — Nodemailer with dev console fallback.
// Production: set SMTP_URL env var. Development: logs to console.
// ============================================================================

import nodemailer, { type Transporter } from 'nodemailer'

let transporter: Transporter | null = null
let usingConsole = false

function getTransporter(): Transporter {
  if (transporter) return transporter
  const smtpUrl = process.env.SMTP_URL
  if (smtpUrl) {
    transporter = nodemailer.createTransport(smtpUrl)
    usingConsole = false
  } else {
    // Dev fallback: stream to JSON file so the verification link can be clicked
    transporter = nodemailer.createTransport({
      streamTransport: true,
      newline: 'unix',
      buffer: true,
    })
    usingConsole = true
  }
  return transporter
}

export interface EmailPayload {
  to: string
  subject: string
  text: string
  html?: string
}

export async function sendEmail(payload: EmailPayload): Promise<{ dev: boolean; preview?: string }> {
  const t = getTransporter()
  const from = process.env.SMTP_FROM || 'AcademiaConnect AI <no-reply@academiaconnect.ai>'
  const info = await t.sendMail({
    from,
    to: payload.to,
    subject: payload.subject,
    text: payload.text,
    html: payload.html,
  })
  if (usingConsole) {
    // In dev mode, expose the rendered email content for local testing
    const preview = info.message.toString()
    console.log('\n========== DEV EMAIL ==========')
    console.log(`To: ${payload.to}`)
    console.log(`Subject: ${payload.subject}`)
    console.log('---')
    console.log(payload.text)
    console.log('===============================\n')
    return { dev: true, preview }
  }
  return { dev: false }
}

// ---------- Templated emails ----------
export function verificationEmailHtml(name: string, verifyUrl: string): string {
  return `
<div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px;">
  <div style="text-align: center; margin-bottom: 24px;">
    <h1 style="color: #6d28d9; margin: 0;">AcademiaConnect AI</h1>
    <p style="color: #64748b; font-size: 13px;">Verify your email address</p>
  </div>
  <p>Hi ${name},</p>
  <p>Thanks for registering with AcademiaConnect AI. Please confirm your email address by clicking the button below:</p>
  <div style="text-align: center; margin: 28px 0;">
    <a href="${verifyUrl}" style="background: #6d28d9; color: #ffffff; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">Verify Email</a>
  </div>
  <p style="font-size: 13px; color: #64748b;">Or paste this URL into your browser:</p>
  <p style="font-size: 12px; background: #f1f5f9; padding: 10px; border-radius: 6px; word-break: break-all;">${verifyUrl}</p>
  <p style="font-size: 13px; color: #64748b;">This link expires in 24 hours.</p>
  <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;">
  <p style="font-size: 12px; color: #94a3b8;">If you did not create an account, you can safely ignore this email.</p>
</div>
  `.trim()
}

export function verificationEmailText(name: string, verifyUrl: string): string {
  return `Hi ${name},

Thanks for registering with AcademiaConnect AI. Please confirm your email address by visiting:

${verifyUrl}

This link expires in 24 hours.

If you did not create an account, you can safely ignore this email.
`
}

export function resendVerificationEmail(name: string, verifyUrl: string): EmailPayload {
  return {
    to: '', // filled by caller
    subject: 'AcademiaConnect AI – Resend: Verify your email',
    text: verificationEmailText(name, verifyUrl),
    html: verificationEmailHtml(name, verifyUrl),
  }
}
