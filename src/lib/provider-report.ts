import { createHmac, timingSafeEqual } from 'node:crypto'
import { getPayload } from 'payload'
import config from '@/payload.config'
import type { ReportRow } from './email-content'
import { SITE_URL } from './email'
import { METRICS, countActivity, type Owner } from './provider-activity'
import { getActivityBetween } from './store'
import { addDays, startOfWeek } from './week'

const token = (userId: string) => createHmac('sha256', process.env.PAYLOAD_SECRET || '').update(`weekly-report:${userId}`).digest('hex')

export const stopUrl = (userId: number | string) => `${SITE_URL}/api/weekrapport-stop?u=${userId}&t=${token(String(userId))}`

export function validStopToken(userId: string, given: string): boolean {
  const expected = Buffer.from(token(userId))
  const actual = Buffer.from(given)
  return Boolean(process.env.PAYLOAD_SECRET) && expected.length === actual.length && timingSafeEqual(expected, actual)
}

/** Last full week (Monday to Sunday) and the week before, for every provider at once. */
export async function collectReports(now: Date) {
  const to = startOfWeek(now)
  const from = addDays(to, -7)
  const payload = await getPayload({ config: await config })
  const all = { depth: 0, pagination: false, overrideAccess: true } as const
  const [current, previous, courses, workspaces, trainers, brands] = await Promise.all([
    getActivityBetween(from, to),
    getActivityBetween(addDays(from, -7), from),
    payload.find({ collection: 'courses', ...all }),
    payload.find({ collection: 'workspaces', ...all }),
    payload.find({ collection: 'trainers', ...all }),
    payload.find({ collection: 'brands', ...all }),
  ])
  const relId = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number }).id : v) as number | string | null | undefined
  const ownerOf = (d: { brand?: unknown; trainer?: unknown }): Owner | null => (relId(d.brand) ? `brand:${relId(d.brand)}` : relId(d.trainer) ? `trainer:${relId(d.trainer)}` : null)
  const targets = new Map<string, Owner>()
  courses.docs.forEach((c) => { const o = ownerOf(c); if (o) targets.set(String(c.id), o) })
  workspaces.docs.forEach((w) => { const o = ownerOf(w as { brand?: unknown; trainer?: unknown }); if (o) targets.set(`workspace:${w.id}`, o) })

  const profileOfUser = new Map<string, Owner>()
  trainers.docs.forEach((t) => { const u = relId(t.owner); if (u) profileOfUser.set(`trainer:${u}`, `trainer:${t.id}`) })
  brands.docs.forEach((b) => { const u = relId(b.owner); if (u) profileOfUser.set(`brand:${u}`, `brand:${b.id}`) })

  const now_ = countActivity(current, targets)
  const before = countActivity(previous, targets)
  const rowsFor = (user: { id: number | string; role?: string | null }): ReportRow[] => {
    const owner = profileOfUser.get(`${user.role}:${user.id}`)
    return METRICS.map((label) => ({ label, value: (owner && now_.get(owner)?.[label]) || 0, previous: (owner && before.get(owner)?.[label]) || 0 }))
  }
  return { from, to, rowsFor }
}
