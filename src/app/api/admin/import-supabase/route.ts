/**
 * One-time copy of the old Supabase tables (leads, registrations,
 * analytics_events) into Neon. Admin only; POST to run.
 * Safe to run twice: rows carry their Supabase id and duplicates are skipped.
 * Remove this route together with src/lib/supabase.ts once the copy is verified.
 */
import { NextResponse } from 'next/server'
import { headers as getHeaders } from 'next/headers'
import { getPayload } from 'payload'
import { sql } from '@payloadcms/db-vercel-postgres'
import config from '@/payload.config'
import { sbSelect, supabaseConfigured, type Lead, type Registration, type AnalyticsEvent } from '@/lib/supabase'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

export async function POST() {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await getHeaders() })
  if ((user as { role?: string } | null)?.role !== 'admin') return NextResponse.json({ error: 'Enkel voor admins.' }, { status: 403 })
  if (!supabaseConfigured()) return NextResponse.json({ error: 'Supabase is niet geconfigureerd.' }, { status: 400 })

  const db = (payload.db as unknown as { drizzle: { execute: (q: unknown) => Promise<{ rowCount?: number | null }> } }).drizzle
  const run = async (q: unknown) => (await db.execute(q)).rowCount ?? 0

  const [leads, regs, events] = await Promise.all([
    sbSelect<Lead>('leads', 'select=*&order=created_at.asc'),
    sbSelect<Registration>('registrations', 'select=*&order=created_at.asc'),
    sbSelect<AnalyticsEvent>('analytics_events', 'select=*&order=created_at.asc'),
  ])

  const added = { leads: 0, registrations: 0, analytics_events: 0 }
  for (const l of leads) {
    added.leads += await run(sql`INSERT INTO "leads" ("name","email","message","target","read","supabase_id","created_at","updated_at")
      VALUES (${l.name || ''}, ${l.email || ''}, ${l.message}, ${l.payload_course_id || ''}, ${Boolean(l.read)}, ${String(l.id)}, ${l.created_at}, ${l.created_at})
      ON CONFLICT ("supabase_id") DO NOTHING`)
  }
  for (const r of regs) {
    added.registrations += await run(sql`INSERT INTO "registrations" ("target","name","email","phone","participant_count","supabase_id","created_at","updated_at")
      VALUES (${r.payload_course_id || ''}, ${r.name || ''}, ${r.email || ''}, ${r.phone}, ${r.participant_count}, ${String(r.id)}, ${r.created_at}, ${r.created_at})
      ON CONFLICT ("supabase_id") DO NOTHING`)
  }
  for (const e of events) {
    added.analytics_events += await run(sql`INSERT INTO "analytics_events" ("event_type","target","trainer_id","brand_id","supabase_id","created_at","updated_at")
      VALUES (${e.event_type}, ${e.payload_course_id}, ${e.payload_trainer_id}, ${e.payload_brand_id}, ${String(e.id)}, ${e.created_at}, ${e.created_at})
      ON CONFLICT ("supabase_id") DO NOTHING`)
  }

  return NextResponse.json({ ok: true, found: { leads: leads.length, registrations: regs.length, analytics_events: events.length }, added })
}
