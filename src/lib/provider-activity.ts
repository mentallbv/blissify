import { isVacancyLead } from './conversion'
import type { AnalyticsEvent, Lead } from './store'

type Activity = { events: AnalyticsEvent[]; leads: Lead[] }
export type Owner = `trainer:${string}` | `brand:${string}`
export const METRICS = ['Profielweergaven', 'Opleidingsweergaven', 'Vacatureweergaven', 'Werkruimteweergaven', 'Aanvragen', 'Sollicitatieklikken', 'Websiteklikken'] as const
type Metric = (typeof METRICS)[number]

/** Counts per provider. `targets` maps a course id or "workspace:<id>" to its owner. */
export function countActivity({ events, leads }: Activity, targets: Map<string, Owner>): Map<Owner, Record<Metric, number>> {
  const out = new Map<Owner, Record<Metric, number>>()
  const add = (owner: Owner | undefined, metric: Metric) => {
    if (!owner) return
    const row = out.get(owner) || (Object.fromEntries(METRICS.map((m) => [m, 0])) as Record<Metric, number>)
    row[metric]++
    out.set(owner, row)
  }
  const VIEW: Record<string, Metric> = { profile_view: 'Profielweergaven', course_view: 'Opleidingsweergaven', vacancy_view: 'Vacatureweergaven', workspace_view: 'Werkruimteweergaven', website_click: 'Websiteklikken' }
  for (const ev of events) {
    const owner: Owner | undefined = ev.payload_brand_id ? `brand:${ev.payload_brand_id}` : ev.payload_trainer_id ? `trainer:${ev.payload_trainer_id}` : targets.get(ev.payload_course_id || '')
    if (isVacancyLead(ev)) add(owner, 'Sollicitatieklikken')
    else if (VIEW[ev.event_type]) add(owner, VIEW[ev.event_type])
  }
  for (const l of leads) add(targets.get(l.payload_course_id), 'Aanvragen')
  return out
}
