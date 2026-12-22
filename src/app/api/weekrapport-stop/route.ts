import { getPayload } from 'payload'
import config from '@/payload.config'
import { SITE_URL } from '@/lib/email'
import { emailLayout, paragraph } from '@/lib/email-layout'
import { validStopToken } from '@/lib/provider-report'

const page = (title: string, content: string, status = 200) =>
  new Response(emailLayout({ siteUrl: SITE_URL, title, content }), { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' } })

const read = (req: Request) => {
  const q = new URL(req.url).searchParams
  const user = q.get('u') || ''
  return /^\d+$/.test(user) && validStopToken(user, q.get('t') || '') ? user : null
}

/** Shows a button instead of stopping at once: mail scanners open every link. */
export async function GET(req: Request) {
  if (!read(req)) return page('Deze link werkt niet', paragraph('Gebruik de link onderaan je laatste weekrapport.'), 400)
  return page('Weekrapport stopzetten?', paragraph('Je ontvangt dan geen wekelijkse cijfers meer. Je statistieken blijven zichtbaar in je dashboard.') + '<form method="post"><button style="margin-top:8px;padding:14px 28px;border:0;border-radius:999px;background:#3F4B5A;color:#fff;font:600 15px Arial,sans-serif;cursor:pointer">Ja, stopzetten</button></form>')
}

/** Also the one-click target of the List-Unsubscribe header. */
export async function POST(req: Request) {
  const user = read(req)
  if (!user) return page('Deze link werkt niet', paragraph('Gebruik de link onderaan je laatste weekrapport.'), 400)
  const payload = await getPayload({ config: await config })
  await payload.update({ collection: 'users', id: user, data: { weeklyReportOptOut: true } as never, overrideAccess: true })
  return page('Weekrapport stopgezet', paragraph('Je ontvangt geen weekrapport meer.'))
}
