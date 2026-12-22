import { createHash } from 'node:crypto'
import { TOPICS, TOPIC_GROUP, type Topic } from './email-content'

/**
 * Mailchimp (newsletter + segments) via the Marketing REST API.
 * Best-effort: every helper is a no-op without configuration, so forms and
 * payment webhooks never break on newsletter errors.
 *
 * One audience, segmented with tags (Mailchimp bills per contact per audience,
 * so separate lists would count people twice). Build the "lists" in Mailchimp
 * as segments on these tags:
 *   Opleiders        Opleider + Opleider Lite / Premium / Ultimate
 *   Merken           Merk & leverancier + Partner Lite / Premium / Ultimate
 *   Gebruikers       Nieuwsbrief, Professional / Eindklant, Cursist, Kandidaat werkruimte
 *   Status           Actief abonnement, Opgezegd
 *   Onboarding       Nieuwe registratie (ticked the tips box; starts the week 1 / month 1 flow)
 *
 * What people want to read about is a group ("Interesses"), not a tag: the weekly
 * newsletter shows blocks per group and people can change it themselves.
 *
 * Env:
 *   MAILCHIMP_API_KEY      e.g. "abc123…-us21" (the part after the dash is the data center)
 *   MAILCHIMP_AUDIENCE_ID  the audience (list) id, Audience → Settings → "Audience ID"
 */
const KEY = process.env.MAILCHIMP_API_KEY || ''
const AUDIENCE = process.env.MAILCHIMP_AUDIENCE_ID || ''
const DC = KEY.split('-')[1] || ''

export function mailchimpConfigured(): boolean {
  return Boolean(KEY && AUDIENCE && DC)
}

export const TAGS = {
  newsletter: 'Nieuwsbrief',
  professional: 'Professional',
  consumer: 'Eindklant',
  student: 'Cursist',
  workspaceCandidate: 'Kandidaat werkruimte',
  trainer: 'Opleider',
  brand: 'Merk & leverancier',
  active: 'Actief abonnement',
  canceled: 'Opgezegd',
  onboarding: 'Nieuwe registratie',
} as const

/** Plan tags, one per tier value in Users.subscriptionTier / brandTier. */
const PLAN_TAGS: Record<string, string> = {
  basis: 'Opleider Lite',
  medium: 'Opleider Premium',
  premium: 'Opleider Ultimate',
  partner_listing: 'Partner Lite',
  partner_professional: 'Partner Premium',
  partner_premium: 'Partner Ultimate',
}
const ALL_PLAN_TAGS = Object.values(PLAN_TAGS)

const memberUrl = (email: string) =>
  `https://${DC}.api.mailchimp.com/3.0/lists/${AUDIENCE}/members/${createHash('md5').update(email.trim().toLowerCase()).digest('hex')}`

const headers = () => ({
  Authorization: `Basic ${Buffer.from(`blissify:${KEY}`).toString('base64')}`,
  'Content-Type': 'application/json',
})

async function setTags(email: string, active: string[], inactive: string[] = []): Promise<boolean> {
  const tags = [
    ...active.map((name) => ({ name, status: 'active' })),
    ...inactive.filter((t) => !active.includes(t)).map((name) => ({ name, status: 'inactive' })),
  ]
  if (!tags.length) return true
  const res = await fetch(`${memberUrl(email)}/tags`, { method: 'POST', headers: headers(), body: JSON.stringify({ tags }) })
  return res.ok
}

type Named = { id: string; title?: string; name?: string }

async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`https://${DC}.api.mailchimp.com/3.0${path}`, {
    method: init.method || 'GET',
    headers: headers(),
    cache: 'no-store',
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  })
  if (!res.ok) throw new Error(`Mailchimp ${init.method || 'GET'} ${path}: ${res.status} ${(await res.text()).slice(0, 300)}`)
  return (res.status === 204 ? null : await res.json()) as T
}

let topicCache: { categoryId: string; ids: Record<Topic, string> } | null = null

/** The "Interesses" group with one option per topic; created on first use. */
async function topicGroup() {
  if (topicCache) return topicCache
  const base = `/lists/${AUDIENCE}/interest-categories`
  const { categories } = await api<{ categories: Named[] }>(`${base}?count=50`)
  const category = categories.find((c) => c.title === TOPIC_GROUP) || (await api<Named>(base, { method: 'POST', body: { title: TOPIC_GROUP, type: 'checkboxes' } }))
  const { interests } = await api<{ interests: Named[] }>(`${base}/${category.id}/interests?count=50`)
  const ids = {} as Record<Topic, string>
  for (const name of TOPICS) {
    ids[name] = (interests.find((i) => i.name === name) || (await api<Named>(`${base}/${category.id}/interests`, { method: 'POST', body: { name } }))).id
  }
  topicCache = { categoryId: category.id, ids }
  return topicCache
}

/**
 * Add or update a contact and tag it. `status_if_new: 'pending'` means a new
 * address gets Mailchimp's confirmation mail (double opt-in, consent proof
 * under GDPR); existing contacts keep their status, so an unsubscribe sticks.
 */
async function upsert(email: string, tags: string[], opts: { name?: string; company?: string; removeTags?: string[]; topics?: readonly Topic[]; reconfirm?: boolean } = {}): Promise<boolean> {
  if (!mailchimpConfigured()) return true
  try {
    const [first, ...rest] = (opts.name || '').trim().split(/\s+/)
    const merge = { ...(first ? { FNAME: first, LNAME: rest.join(' ') } : {}), ...(opts.company ? { COMPANY: opts.company } : {}) }
    const group = opts.topics?.length ? await topicGroup() : null
    const res = await fetch(memberUrl(email), {
      method: 'PUT',
      headers: headers(),
      body: JSON.stringify({
        email_address: email,
        status_if_new: 'pending',
        ...(opts.reconfirm ? { status: 'pending' } : {}),
        ...(Object.keys(merge).length ? { merge_fields: merge } : {}),
        ...(group ? { interests: Object.fromEntries(opts.topics!.map((t) => [group.ids[t], true])) } : {}),
      }),
    })
    if (!res.ok) return false
    return await setTags(email, tags, opts.removeTags)
  } catch {
    return false
  }
}

export type NewsletterResult = { ok: boolean; alreadySubscribed?: boolean }
export type Audience = 'professional' | 'consumer'

/**
 * Footer or popup signup. The footer's "Waar ben je naar op zoek?" answer is a tag,
 * the popup's topics are groups. No topics chosen means all of them.
 */
export async function newsletterSignup(email: string, audience?: Audience, topics: readonly Topic[] = TOPICS): Promise<NewsletterResult> {
  if (!mailchimpConfigured()) return { ok: true }
  try {
    const current = await fetch(memberUrl(email), { headers: headers(), cache: 'no-store' })
    const status = current.ok ? ((await current.json()) as { status?: string }).status : undefined
    const alreadySubscribed = status === 'subscribed'
    const tags: string[] = [TAGS.newsletter, ...(audience ? [TAGS[audience]] : [])]
    // Someone who left earlier and signs up again gets a new confirmation mail.
    const ok = await upsert(email, tags, { topics: topics.length ? topics : TOPICS, reconfirm: status === 'unsubscribed' })
    return { ok, alreadySubscribed }
  } catch {
    return { ok: false }
  }
}

/** Course enquiry or registration where the person ticked the newsletter box. */
export const mailchimpAddStudent = (email: string, name?: string) =>
  upsert(email, [TAGS.newsletter, TAGS.student], { name, topics: TOPICS })

/** Workspace application where the person ticked the newsletter box. */
export const mailchimpAddWorkspaceCandidate = (email: string, name?: string) =>
  upsert(email, [TAGS.newsletter, TAGS.workspaceCandidate], { name, topics: TOPICS })

/** New provider account that ticked "tips": starts the week 1 / month 1 flow. Not a newsletter signup. */
export const mailchimpAddRegistration = (email: string, role: 'trainer' | 'brand', company: string) =>
  upsert(email, [TAGS.onboarding, role === 'brand' ? TAGS.brand : TAGS.trainer], { company })

/** Paid subscription (Mollie webhook): role, current plan and "Actief abonnement". */
export function mailchimpAddCustomer(email: string, role: string | undefined, tier: string, name?: string) {
  const plan = PLAN_TAGS[tier]
  const roleTag = role === 'brand' ? TAGS.brand : TAGS.trainer
  return upsert(email, [roleTag, TAGS.active, ...(plan ? [plan] : [])], {
    name,
    removeTags: [...ALL_PLAN_TAGS, TAGS.canceled],
  })
}

/** Cancelled subscription: keep the contact, swap "Actief abonnement" for "Opgezegd". */
export async function mailchimpMarkCanceled(email: string): Promise<boolean> {
  if (!mailchimpConfigured()) return true
  try {
    return await setTags(email, [TAGS.canceled], [TAGS.active])
  } catch {
    return false
  }
}

type Campaign = { id: string; status: string; settings?: { title?: string } }

/**
 * Creates and sends the weekly newsletter to people who follow at least one of
 * `topics`. `title` identifies the week: a second run for the same week never
 * sends twice, and picks up a campaign that was created but not sent.
 */
export async function sendNewsletterCampaign(o: { title: string; subject: string; html: string; topics: Topic[] }): Promise<'sent' | 'already_sent' | 'no_recipients'> {
  const group = await topicGroup()
  const { campaigns } = await api<{ campaigns: Campaign[] }>('/campaigns?count=50&sort_field=create_time&sort_dir=DESC&fields=campaigns.id,campaigns.status,campaigns.settings.title')
  const existing = campaigns.find((c) => c.settings?.title === o.title)
  if (existing && existing.status !== 'save') return 'already_sent'

  const list = await api<{ campaign_defaults: { from_name: string; from_email: string } }>(`/lists/${AUDIENCE}?fields=campaign_defaults`)
  const body = {
    type: 'regular',
    recipients: {
      list_id: AUDIENCE,
      segment_opts: {
        match: 'any',
        conditions: [{ condition_type: 'Interests', field: `interests-${group.categoryId}`, op: 'interestcontains', value: o.topics.map((t) => group.ids[t]) }],
      },
    },
    settings: { title: o.title, subject_line: o.subject, from_name: list.campaign_defaults.from_name || 'Blissify', reply_to: list.campaign_defaults.from_email },
  }
  const campaign = existing
    ? await api<Campaign & { recipients?: { recipient_count?: number } }>(`/campaigns/${existing.id}`, { method: 'PATCH', body })
    : await api<Campaign & { recipients?: { recipient_count?: number } }>('/campaigns', { method: 'POST', body })
  await api(`/campaigns/${campaign.id}/content`, { method: 'PUT', body: { html: o.html } })
  if (campaign.recipients?.recipient_count === 0) return 'no_recipients'
  await api(`/campaigns/${campaign.id}/actions/send`, { method: 'POST' })
  return 'sent'
}
