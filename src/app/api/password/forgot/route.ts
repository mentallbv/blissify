import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { emailHtml, sendEmail } from '@/lib/email'

const HOUR = 60 * 60 * 1000

/**
 * POST /api/password/forgot {email} - mails a reset link. Payload makes the
 * token (valid 1 hour); we send our own Dutch email via Resend, since Payload
 * has no email adapter here. Always answers the same, so the form cannot be
 * used to find out which addresses have an account.
 */
export async function POST(req: Request) {
  const ok = NextResponse.json({ ok: true })
  try {
    const body = (await req.json().catch(() => ({}))) as { email?: unknown }
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 200) : ''
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return NextResponse.json({ error: 'Vul een geldig e-mailadres in.' }, { status: 400 })
    }
    const payload = await getPayload({ config: await config })
    const token = await payload
      .forgotPassword({ collection: 'users', data: { email }, disableEmail: true, expiration: HOUR })
      .catch(() => null)
    if (!token) return ok
    // The link points at the host the request came from (staging or blissify.eu).
    const link = `${new URL(req.url).origin}/wachtwoord-herstellen?token=${encodeURIComponent(String(token))}`
    await sendEmail({
      to: email,
      subject: 'Stel je Blissify-wachtwoord opnieuw in',
      html: emailHtml(
        [
          'Hallo,',
          'We kregen een aanvraag om het wachtwoord van je Blissify-account opnieuw in te stellen. Klik op de knop hieronder om een nieuw wachtwoord te kiezen. De link is 1 uur geldig.',
          link,
          'Heb je dit niet zelf aangevraagd? Dan mag je deze e-mail negeren; je huidige wachtwoord blijft gewoon werken.',
          '',
          'Groeten,',
          'Het Blissify-team',
        ],
        'Nieuw wachtwoord kiezen',
      ),
    })
    return ok
  } catch (err) {
    console.error('[password/forgot]', err)
    return ok
  }
}
