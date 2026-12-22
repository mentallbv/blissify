import type { AnalyticsEvent } from '@/lib/store'

/**
 * Meeting Nov 2026, item 5: a conversion is a click to the provider's (course) website,
 * a click on "inschrijven", or a sent popup form (lead). Social clicks don't count.
 * Ratio = conversions ÷ views of the profile and its opleidingen.
 */
export function countConversions(clicks: AnalyticsEvent[], leadCount: number): number {
  const seen = new Set<string>()
  let n = 0
  clicks.forEach((ev) => {
    if (ev.event_type !== 'website_click' && ev.event_type !== 'register_click') return
    if (seen.has(ev.id)) return // getClickEvents can return the same event via the profile and via a course
    seen.add(ev.id)
    n++
  })
  return n + leadCount
}

/**
 * A vacature lead: the visitor opened the apply link, chose a mail option or copied the address.
 * The application itself goes straight to the poster. Before Dec 2026 mail options were stored as register_click.
 */
export function isVacancyLead(ev: AnalyticsEvent): boolean {
  return ev.event_type === 'apply_click' || (ev.event_type === 'register_click' && Boolean(ev.payload_course_id?.startsWith('vacancy:')))
}

export function conversionRate(conversions: number, views: number): string {
  return views > 0 ? `${((conversions / views) * 100).toFixed(1).replace('.', ',')}%` : '-'
}
