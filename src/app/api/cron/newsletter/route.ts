import { NextResponse } from 'next/server'
import { SITE_URL } from '@/lib/email'
import { newsletterMail, topicsWithNews } from '@/lib/email-content'
import { cronCaller } from '@/lib/cron-auth'
import { mailchimpConfigured, sendNewsletterCampaign } from '@/lib/mailchimp'
import { collectNewsletter } from '@/lib/newsletter'
import { weekKey } from '@/lib/week'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * GET /api/cron/newsletter - weekly newsletter through Mailchimp (vercel.json).
 * Sends only with NEWSLETTER_AUTOSEND=true. An admin can open ?preview=1 to see
 * this week's mail in the browser; that never sends.
 */
export async function GET(req: Request) {
  const caller = await cronCaller(req)
  if (!caller) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const now = new Date()
    const data = await collectNewsletter(now)
    const mail = newsletterMail(SITE_URL, data)
    if (caller === 'preview') return new Response(mail.html.replace(/\*\|(INTERESTED:[^|]*|END:INTERESTED)\|\*/g, ''), { headers: { 'Content-Type': 'text/html; charset=utf-8' } })

    const topics = topicsWithNews(data)
    if (!topics.length) return NextResponse.json({ ok: true, skipped: 'nothing new' })
    if (process.env.NEWSLETTER_AUTOSEND !== 'true' || !mailchimpConfigured()) return NextResponse.json({ ok: true, skipped: 'sending is off', topics })
    const result = await sendNewsletterCampaign({ title: `Weekbrief ${weekKey(now)}`, ...mail, topics })
    return NextResponse.json({ ok: true, result, topics })
  } catch (err) {
    console.error('[cron] newsletter failed', err)
    return NextResponse.json({ error: 'Newsletter failed' }, { status: 500 })
  }
}
