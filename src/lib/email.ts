/**
 * Transactional email via the Resend REST API (https://resend.com/docs/api-reference).
 * Implemented with `fetch` so no SDK dependency is required. Sends are best-effort:
 * if RESEND_API_KEY is missing or the request fails, helpers resolve to `false`
 * instead of throwing, so form submissions never break on email errors.
 */

import { emailLayout } from './email-layout'

const RESEND_KEY = process.env.RESEND_API_KEY
const FROM = process.env.EMAIL_FROM || 'Blissify <noreply@blissify.be>'
export const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'lonne@blissify.be'
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://blissify.be'

export function emailConfigured(): boolean {
  return Boolean(RESEND_KEY)
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)
}

/** Wraps plain lines into the branded layout. Each line is escaped. */
export function emailHtml(lines: string[], buttonLabel = 'E-mailadres bevestigen'): string {
  const body = lines
    .map((l) => {
      if (l === '') return '<div style="height:12px"></div>'
      if (/^https?:\/\/\S+$/.test(l)) {
        const safeUrl = escapeHtml(l)
        return `<p style="margin:20px 0"><a href="${safeUrl}" style="display:inline-block;background:#5A697C;color:#fff;text-decoration:none;padding:12px 18px;border-radius:6px;font-size:14px">${escapeHtml(buttonLabel)}</a></p>`
      }
      return `<p style="margin:0 0 12px;font-size:15px;line-height:1.7;color:#2C3440">${escapeHtml(l)}</p>`
    })
    .join('')
  return emailLayout({ siteUrl: SITE_URL, content: `<div style="font-family:Arial,Helvetica,sans-serif">${body}</div>` })
}

/** Sends one email. Returns true on success, false otherwise (never throws). */
export async function sendEmail(opts: {
  to: string | string[]
  subject: string
  html?: string
  text?: string
  replyTo?: string
  headers?: Record<string, string>
  /** Resend drops a repeat with the same key within 24 hours. */
  idempotencyKey?: string
}): Promise<boolean> {
  if (!RESEND_KEY) {
    console.warn('[email] RESEND_API_KEY ontbreekt - e-mail niet verstuurd naar', opts.to)
    return false
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_KEY}`, 'Content-Type': 'application/json', ...(opts.idempotencyKey ? { 'Idempotency-Key': opts.idempotencyKey } : {}) },
      body: JSON.stringify({
        from: FROM,
        to: Array.isArray(opts.to) ? opts.to : [opts.to],
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
        reply_to: opts.replyTo,
        headers: opts.headers,
      }),
    })
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      console.error(`[email] Resend ${res.status} bij verzenden naar ${JSON.stringify(opts.to)}: ${detail}`)
      return false
    }
    return true
  } catch (err) {
    console.error('[email] Verzenden mislukt naar', opts.to, err)
    return false
  }
}
