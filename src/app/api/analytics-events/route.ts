import { NextResponse } from 'next/server'
import { insertEvent } from '@/lib/store'

// Which column the id goes in: the event's target, or the profile it counts towards.
const KIND_FIELD: Record<string, 'target' | 'trainerId' | 'brandId'> = {
  course: 'target',
  trainer: 'trainerId',
  brand: 'brandId',
  vacancy: 'target',
  workspace: 'target',
}

// Click event types (view is the default). event_type is a free-form column,
// so no schema change is needed to add these.
const CLICK_TYPES = new Set(['website_click', 'social_click', 'register_click', 'apply_click'])

/** POST /api/analytics-events - record a lightweight analytics event. Public. */
export async function POST(req: Request) {
  try {
    const body = await req.json()
    const kind = String(body.kind || '')
    const id = body.id != null ? String(body.id) : null
    const field = KIND_FIELD[kind]
    if (!field || !id) return NextResponse.json({ ok: false }, { status: 400 })

    // `type` selects a click event; otherwise it's a page view.
    const type = String(body.type || '')
    // Vacature views (phase 4): attributed to the owning profile, with the
    // vacancy id prefixed so per-publication stats can tell it from a course.
    if (kind === 'vacancy' || kind === 'workspace') {
      const ownerField = body.ownerKind === 'brand' ? 'brandId' : body.ownerKind === 'trainer' ? 'trainerId' : null
      if (!ownerField || body.ownerId == null) return NextResponse.json({ ok: false }, { status: 400 })
      // Lonne 14/12 #8: website / apply-link clicks on vacatures and werkruimtes were dropped; store them as clicks for the owner.
      const eventType = CLICK_TYPES.has(type) ? type : `${kind}_view`
      const stored = await insertEvent({ eventType, target: `${kind}:${id}`, [ownerField]: String(body.ownerId) })
      return NextResponse.json({ ok: true, stored })
    }
    const eventType = CLICK_TYPES.has(type) ? type : kind === 'course' ? 'course_view' : 'profile_view'
    const stored = await insertEvent({ eventType, [field]: id })
    return NextResponse.json({ ok: true, stored })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
