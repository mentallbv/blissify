import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { cronCaller } from '@/lib/cron-auth'
import { SITE_URL, sendEmail } from '@/lib/email'
import { providerReportMail } from '@/lib/email-content'
import { isEntitled } from '@/lib/entitlement'
import { collectReports, stopUrl } from '@/lib/provider-report'
import { tierForUser } from '@/lib/tier-features'
import { periodLabel, startOfWeek, weekKey } from '@/lib/week'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

type ReportUser = { id: number; email: string; name?: string | null; role?: string | null; subscriptionStatus?: string | null; subscriptionExpiresAt?: string | null; subscriptionTier?: string | null; brandTier?: string | null; weeklyReportOptOut?: boolean | null; weeklyReportSentAt?: string | null }

/**
 * GET /api/cron/provider-report - last week's figures to each provider, via Resend.
 * Premium and Ultimate get their numbers; Lite gets a short note without numbers,
 * and only in a week with activity. Sends only with PROVIDER_REPORT_AUTOSEND=true.
 * Runs Monday and Tuesday: Tuesday picks up whoever Monday's run did not reach.
 * An admin can open ?preview=<user id> to see one report; that never sends.
 */
export async function GET(req: Request) {
  const caller = await cronCaller(req)
  if (!caller) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const started = Date.now()
  try {
    const now = new Date()
    const payload = await getPayload({ config: await config })
    const { from, to, rowsFor } = await collectReports(now)
    const mailFor = (u: ReportUser) => {
      const rows = rowsFor(u)
      const full = tierForUser(u).features.hasAnalytics
      return { active: rows.some((r) => r.value > 0 || (full && r.previous > 0)), mail: providerReportMail(SITE_URL, { name: u.name || 'aanbieder', period: periodLabel(from, to), rows, full, stopUrl: stopUrl(u.id) }) }
    }

    if (caller === 'preview') {
      const id = new URL(req.url).searchParams.get('preview') || ''
      const user = await payload.findByID({ collection: 'users', id, depth: 0, overrideAccess: true }).catch(() => null)
      if (!user) return NextResponse.json({ error: 'Gebruik ?preview=<gebruikers-id>.' }, { status: 404 })
      return new Response(mailFor(user as unknown as ReportUser).mail.html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
    }
    if (process.env.PROVIDER_REPORT_AUTOSEND !== 'true') return NextResponse.json({ ok: true, skipped: 'sending is off' })

    const users = await payload.find({ collection: 'users', where: { role: { in: ['trainer', 'brand'] } }, depth: 0, pagination: false, overrideAccess: true })
    const monday = startOfWeek(now)
    let sent = 0
    let failed = 0
    let left = 0
    for (const u of users.docs as unknown as ReportUser[]) {
      if (u.weeklyReportOptOut || !isEntitled(u)) continue
      if (u.weeklyReportSentAt && new Date(u.weeklyReportSentAt) >= monday) continue
      const { active, mail } = mailFor(u)
      if (!active) continue
      if (Date.now() - started > 45_000) { left++; continue }
      const ok = await sendEmail({
        to: u.email,
        ...mail,
        idempotencyKey: `weekrapport/${weekKey(now)}/${u.id}`,
        headers: { 'List-Unsubscribe': `<${stopUrl(u.id)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      })
      if (ok) {
        sent++
        await payload.update({ collection: 'users', id: u.id, data: { weeklyReportSentAt: now.toISOString() } as never, overrideAccess: true })
      } else failed++
      await new Promise((r) => setTimeout(r, 550)) // Resend allows about two requests per second
    }
    return NextResponse.json({ ok: failed === 0, sent, failed, left }, { status: failed ? 500 : 200 })
  } catch (err) {
    console.error('[cron] provider report failed', err)
    return NextResponse.json({ error: 'Report failed' }, { status: 500 })
  }
}
