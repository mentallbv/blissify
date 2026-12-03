/**
 * Lightweight Supabase access via the PostgREST endpoint using `fetch`.
 * Implemented without `@supabase/supabase-js` to avoid an extra dependency;
 * the REST interface is stable and works in both server and edge runtimes.
 *
 * Env:
 *   SUPABASE_URL                 (server) e.g. https://xxxx.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY    (server, never exposed to the browser)
 *   NEXT_PUBLIC_SUPABASE_URL     (browser)
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY(browser)
 *
 * All helpers degrade gracefully (return [] / {ok:false}) when env is missing,
 * so the app runs before Supabase is provisioned.
 */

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

const SERVER_URL = process.env.SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

export function supabaseConfigured(): boolean {
  return Boolean(SERVER_URL && SERVICE_KEY)
}

function serverHeaders(): Record<string, string> {
  const key = SERVICE_KEY as string
  // Legacy service_role keys are JWTs and also go in Authorization. The newer
  // "sb_secret_…" keys are not JWTs: Supabase reads them from `apikey` only.
  return key.startsWith('sb_')
    ? { apikey: key, 'Content-Type': 'application/json' }
    : { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
}

/** GET rows from a table with a raw PostgREST query string (server-side, service role). */
export async function sbSelect<T>(table: string, query: string): Promise<T[]> {
  if (!supabaseConfigured()) return []
  // PostgREST caps a response at 1000 rows. With `order=created_at.asc` that
  // meant the newest events never showed once a profile passed 1000, so page
  // through until a short page comes back (queries with their own limit run once).
  const PAGE = 1000
  const own = /(^|&)limit=/.test(query)
  const rows: T[] = []
  try {
    for (let offset = 0; offset < 50 * PAGE; offset += PAGE) {
      const res = await fetch(`${SERVER_URL}/rest/v1/${table}?${query}${own ? '' : `&limit=${PAGE}&offset=${offset}`}`, {
        headers: serverHeaders(),
        cache: 'no-store',
      })
      if (!res.ok) {
        // Failed reads used to vanish into an empty list, so dashboards showed 0 without any trace.
        console.error(`[supabase] select ${table} ${res.status}: ${(await res.text().catch(() => '')).slice(0, 300)}`)
        return rows
      }
      const page = (await res.json()) as T[]
      rows.push(...page)
      if (own || page.length < PAGE) break
    }
    return rows
  } catch (err) {
    console.error(`[supabase] select ${table} failed`, err)
    return rows
  }
}

/** INSERT a row (server-side, service role). */
export async function sbInsert<T>(table: string, row: Record<string, unknown>): Promise<T | null> {
  if (!supabaseConfigured()) return null
  try {
    const res = await fetch(`${SERVER_URL}/rest/v1/${table}`, {
      method: 'POST',
      headers: { ...serverHeaders(), Prefer: 'return=representation' },
      body: JSON.stringify(row),
    })
    if (!res.ok) {
      // A failed save used to be silent (callers still reported success), which hid a paused project for days.
      console.error(`[supabase] insert ${table} ${res.status}: ${(await res.text().catch(() => '')).slice(0, 300)}`)
      return null
    }
    const data = (await res.json()) as T[]
    return data[0] ?? null
  } catch (err) {
    console.error(`[supabase] insert ${table} failed`, err)
    return null
  }
}

/** PATCH rows matching a query (server-side, service role). */
export async function sbUpdate(table: string, query: string, patch: Record<string, unknown>): Promise<boolean> {
  if (!supabaseConfigured()) return false
  try {
    const res = await fetch(`${SERVER_URL}/rest/v1/${table}?${query}`, {
      method: 'PATCH',
      headers: { ...serverHeaders(), Prefer: 'return=minimal' },
      body: JSON.stringify(patch),
    })
    return res.ok
  } catch {
    return false
  }
}

/** Builds a PostgREST `in.(a,b,c)` filter value. */
export function inList(values: (string | number)[]): string {
  return `in.(${values.map((v) => `"${v}"`).join(',')})`
}

// ── Domain helpers ────────────────────────────────────────────────────────

export async function getLeadsForCourses(courseIds: (string | number)[]): Promise<Lead[]> {
  if (courseIds.length === 0) return []
  const q = `select=*&payload_course_id=${inList(courseIds)}&order=created_at.desc`
  return sbSelect<Lead>('leads', q)
}

export async function getRegistrationsForCourses(courseIds: (string | number)[]): Promise<Registration[]> {
  if (courseIds.length === 0) return []
  const q = `select=*&payload_course_id=${inList(courseIds)}&order=created_at.desc`
  return sbSelect<Registration>('registrations', q)
}

export async function getProfileViewEvents(opts: { trainerId?: number; brandId?: number }): Promise<AnalyticsEvent[]> {
  const filter = opts.brandId
    ? `payload_brand_id=eq.${opts.brandId}`
    : opts.trainerId
      ? `payload_trainer_id=eq.${opts.trainerId}`
      : null
  if (!filter) return []
  return sbSelect<AnalyticsEvent>('analytics_events', `select=*&event_type=eq.profile_view&${filter}&order=created_at.asc`)
}

/** vacancy_view events for a profile's vacatures. */
export async function getVacancyViewEvents(opts: { trainerId?: number; brandId?: number }): Promise<AnalyticsEvent[]> {
  const filter = opts.brandId ? `payload_brand_id=eq.${opts.brandId}` : opts.trainerId ? `payload_trainer_id=eq.${opts.trainerId}` : null
  if (!filter) return []
  return sbSelect<AnalyticsEvent>('analytics_events', `select=*&event_type=eq.vacancy_view&${filter}&order=created_at.asc`)
}

/** workspace_view events for a profile's werkruimtes. */
export async function getWorkspaceViewEvents(opts: { trainerId?: number; brandId?: number }): Promise<AnalyticsEvent[]> {
  const filter = opts.brandId ? `payload_brand_id=eq.${opts.brandId}` : opts.trainerId ? `payload_trainer_id=eq.${opts.trainerId}` : null
  if (!filter) return []
  return sbSelect<AnalyticsEvent>('analytics_events', `select=*&event_type=eq.workspace_view&${filter}&order=created_at.asc`)
}

/** course_view events for the given courses (for per-course view counts + trend). */
export async function getCourseViewEvents(courseIds: (string | number)[]): Promise<AnalyticsEvent[]> {
  if (courseIds.length === 0) return []
  return sbSelect<AnalyticsEvent>('analytics_events', `select=*&event_type=eq.course_view&payload_course_id=${inList(courseIds)}&order=created_at.asc`)
}

/**
 * Click events (website / social / inschrijf) for a profile and its courses.
 * Returns every click event attributed to the profile OR one of its courses,
 * so the dashboard can total website/social clicks and compute CTR per course.
 */
export async function getClickEvents(opts: { trainerId?: number; brandId?: number; courseIds?: (string | number)[] }): Promise<AnalyticsEvent[]> {
  const clickFilter = `event_type=in.(website_click,social_click,register_click)`
  const results: AnalyticsEvent[] = []
  if (opts.brandId) {
    results.push(...(await sbSelect<AnalyticsEvent>('analytics_events', `select=*&${clickFilter}&payload_brand_id=eq.${opts.brandId}&order=created_at.asc`)))
  }
  if (opts.trainerId) {
    results.push(...(await sbSelect<AnalyticsEvent>('analytics_events', `select=*&${clickFilter}&payload_trainer_id=eq.${opts.trainerId}&order=created_at.asc`)))
  }
  if (opts.courseIds && opts.courseIds.length) {
    results.push(...(await sbSelect<AnalyticsEvent>('analytics_events', `select=*&${clickFilter}&payload_course_id=${inList(opts.courseIds)}&order=created_at.asc`)))
  }
  return results
}
