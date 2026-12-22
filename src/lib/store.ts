/**
 * Requests, sign-ups and analytics events, stored in Neon through Payload.
 * Replaces the Supabase tables (Dec 2026): Supabase's free plan paused the
 * project and every save failed silently for over a week.
 *
 * The exported row shapes keep the old Supabase column names (snake_case,
 * `payload_course_id`, `created_at`), so the dashboards did not have to change.
 */
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'

export type Lead = {
  id: string
  name: string
  email: string
  message: string | null
  payload_course_id: string
  read: boolean
  created_at: string
}

export type Registration = {
  id: string
  payload_course_id: string
  name: string
  email: string
  phone: string | null
  participant_count: number | null
  created_at: string
}

export type AnalyticsEvent = {
  id: string
  event_type: string
  payload_course_id: string | null
  payload_trainer_id: string | null
  payload_brand_id: string | null
  created_at: string
}

type Doc = Record<string, any>

async function db(): Promise<Payload> {
  return getPayload({ config: await config })
}

const toLead = (d: Doc): Lead => ({
  id: String(d.id),
  name: d.name || '',
  email: d.email || '',
  message: d.message ?? null,
  payload_course_id: d.target || '',
  read: Boolean(d.read),
  created_at: d.createdAt,
})

const toRegistration = (d: Doc): Registration => ({
  id: String(d.id),
  payload_course_id: d.target || '',
  name: d.name || '',
  email: d.email || '',
  phone: d.phone ?? null,
  participant_count: typeof d.participantCount === 'number' ? d.participantCount : null,
  created_at: d.createdAt,
})

const toEvent = (d: Doc): AnalyticsEvent => ({
  id: String(d.id),
  event_type: d.eventType,
  payload_course_id: d.target ?? null,
  payload_trainer_id: d.trainerId ?? null,
  payload_brand_id: d.brandId ?? null,
  created_at: d.createdAt,
})

async function findAll(collection: 'leads' | 'registrations' | 'analytics-events', where: Doc, sort = '-createdAt'): Promise<Doc[]> {
  try {
    const payload = await db()
    const res = await payload.find({ collection, where: where as never, sort, depth: 0, pagination: false, overrideAccess: true })
    return res.docs as Doc[]
  } catch (err) {
    console.error(`[store] find ${collection} failed`, err)
    return []
  }
}

async function create(collection: 'leads' | 'registrations' | 'analytics-events', data: Doc): Promise<Doc | null> {
  try {
    const payload = await db()
    return (await payload.create({ collection, data: data as never, overrideAccess: true, depth: 0 })) as Doc
  } catch (err) {
    console.error(`[store] create ${collection} failed`, err)
    return null
  }
}

const ids = (values: (string | number)[]) => values.map((v) => String(v))

// ── Writes ──────────────────────────────────────────────────────────────

export async function insertLead(row: { name: string; email: string; message?: string | null; target: string }): Promise<Lead | null> {
  const d = await create('leads', { name: row.name, email: row.email, message: row.message ?? null, target: row.target, read: false })
  return d ? toLead(d) : null
}

export async function insertRegistration(row: { target: string; name: string; email: string; phone?: string | null; participantCount?: number | null }): Promise<Registration | null> {
  const d = await create('registrations', { target: row.target, name: row.name, email: row.email, phone: row.phone ?? null, participantCount: row.participantCount ?? null })
  return d ? toRegistration(d) : null
}

export async function insertEvent(row: { eventType: string; target?: string | null; trainerId?: string | null; brandId?: string | null }): Promise<boolean> {
  return Boolean(await create('analytics-events', { eventType: row.eventType, target: row.target ?? null, trainerId: row.trainerId ?? null, brandId: row.brandId ?? null }))
}

export async function getLeadById(id: string): Promise<Lead | null> {
  try {
    const payload = await db()
    const d = await payload.findByID({ collection: 'leads', id, depth: 0, overrideAccess: true })
    return d ? toLead(d as Doc) : null
  } catch {
    return null
  }
}

export async function setLeadRead(id: string, read: boolean): Promise<boolean> {
  try {
    const payload = await db()
    await payload.update({ collection: 'leads', id, data: { read } as never, overrideAccess: true, depth: 0 })
    return true
  } catch (err) {
    console.error('[store] update lead failed', err)
    return false
  }
}

// ── Reads ───────────────────────────────────────────────────────────────

export async function getLeadsForCourses(courseIds: (string | number)[]): Promise<Lead[]> {
  if (courseIds.length === 0) return []
  return (await findAll('leads', { target: { in: ids(courseIds) } })).map(toLead)
}

/** Newest first, for Admin → Aanvragen. */
export async function getAllLeads(limit = 500): Promise<Lead[]> {
  try {
    const payload = await db()
    const res = await payload.find({ collection: 'leads', sort: '-createdAt', limit, depth: 0, overrideAccess: true })
    return (res.docs as Doc[]).map(toLead)
  } catch (err) {
    console.error('[store] find leads failed', err)
    return []
  }
}

export async function getRegistrationsForCourses(courseIds: (string | number)[]): Promise<Registration[]> {
  if (courseIds.length === 0) return []
  return (await findAll('registrations', { target: { in: ids(courseIds) } })).map(toRegistration)
}

/** Distinct sender addresses of requests and sign-ups for these courses (social proof). */
export async function getContactEmailsForCourses(courseIds: (string | number)[]): Promise<string[]> {
  if (courseIds.length === 0) return []
  const [leads, regs] = await Promise.all([getLeadsForCourses(courseIds), getRegistrationsForCourses(courseIds)])
  return [...leads, ...regs].map((r) => r.email)
}

const ownerWhere = (opts: { trainerId?: number; brandId?: number }): Doc | null =>
  opts.brandId ? { brandId: { equals: String(opts.brandId) } } : opts.trainerId ? { trainerId: { equals: String(opts.trainerId) } } : null

async function eventsFor(eventType: string, opts: { trainerId?: number; brandId?: number }): Promise<AnalyticsEvent[]> {
  const owner = ownerWhere(opts)
  if (!owner) return []
  return (await findAll('analytics-events', { and: [{ eventType: { equals: eventType } }, owner] }, 'createdAt')).map(toEvent)
}

/** Every event / request in [from, to), for the weekly provider report. Throws, so a failed read never becomes a report full of zeros. */
export async function getActivityBetween(from: Date, to: Date): Promise<{ events: AnalyticsEvent[]; leads: Lead[] }> {
  const payload = await db()
  const where = { and: [{ createdAt: { greater_than_equal: from.toISOString() } }, { createdAt: { less_than: to.toISOString() } }] } as never
  const [events, leads] = await Promise.all([
    payload.find({ collection: 'analytics-events', where, depth: 0, pagination: false, overrideAccess: true }),
    payload.find({ collection: 'leads', where, depth: 0, pagination: false, overrideAccess: true }),
  ])
  return { events: (events.docs as Doc[]).map(toEvent), leads: (leads.docs as Doc[]).map(toLead) }
}

export const getProfileViewEvents = (opts: { trainerId?: number; brandId?: number }) => eventsFor('profile_view', opts)
/** vacancy_view events for a profile's vacatures. */
export const getVacancyViewEvents = (opts: { trainerId?: number; brandId?: number }) => eventsFor('vacancy_view', opts)
/** workspace_view events for a profile's werkruimtes. */
export const getWorkspaceViewEvents = (opts: { trainerId?: number; brandId?: number }) => eventsFor('workspace_view', opts)

/** course_view events for the given courses (for per-course view counts + trend). */
export async function getCourseViewEvents(courseIds: (string | number)[]): Promise<AnalyticsEvent[]> {
  if (courseIds.length === 0) return []
  return (await findAll('analytics-events', { and: [{ eventType: { equals: 'course_view' } }, { target: { in: ids(courseIds) } }] }, 'createdAt')).map(toEvent)
}

/**
 * Click events (website / social / inschrijf) for a profile and its courses:
 * every click attributed to the profile OR one of its courses.
 */
export async function getClickEvents(opts: { trainerId?: number; brandId?: number; courseIds?: (string | number)[] }): Promise<AnalyticsEvent[]> {
  const or: Doc[] = []
  if (opts.brandId) or.push({ brandId: { equals: String(opts.brandId) } })
  if (opts.trainerId) or.push({ trainerId: { equals: String(opts.trainerId) } })
  if (opts.courseIds?.length) or.push({ target: { in: ids(opts.courseIds) } })
  if (!or.length) return []
  return (await findAll('analytics-events', { and: [{ eventType: { in: ['website_click', 'social_click', 'register_click', 'apply_click'] } }, { or }] }, 'createdAt')).map(toEvent)
}
