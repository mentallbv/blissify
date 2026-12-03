import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import { redirect } from 'next/navigation'
import { sbSelect, supabaseConfigured, type Lead } from '@/lib/supabase'

type Target = { kind: 'Opleiding' | 'Werkruimte'; title: string; owner: string; adminHref: string; siteHref: string | null }

const ownerName = (doc: Record<string, any>): string => {
  const o = doc.trainer || doc.brand
  return o && typeof o === 'object' ? o.displayName || o.name || '' : ''
}

/**
 * Admin → Aanvragen: every contact request for opleidingen and werkruimtes.
 * Leads live in Supabase, not in Payload, so they had no admin overview.
 * Read-only; providers still answer from their own dashboard.
 */
export async function LeadsView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  if ((req.user as { role?: string } | null)?.role !== 'admin') redirect('/admin')
  const filter = typeof searchParams?.soort === 'string' ? searchParams.soort : ''

  const leads = supabaseConfigured() ? await sbSelect<Lead>('leads', 'select=*&order=created_at.desc&limit=500') : []
  const wsIds = new Set<number>()
  const courseIds = new Set<number>()
  for (const l of leads) {
    const ref = String(l.payload_course_id || '')
    if (ref.startsWith('workspace:')) wsIds.add(Number(ref.slice(10)))
    else if (/^\d+$/.test(ref)) courseIds.add(Number(ref))
  }
  const targets = new Map<string, Target>()
  const [courses, workspaces] = await Promise.all([
    courseIds.size
      ? req.payload.find({ collection: 'courses', where: { id: { in: [...courseIds] } }, depth: 1, limit: courseIds.size, overrideAccess: true }).catch(() => null)
      : null,
    wsIds.size
      ? req.payload.find({ collection: 'workspaces', where: { id: { in: [...wsIds] } }, depth: 1, limit: wsIds.size, overrideAccess: true }).catch(() => null)
      : null,
  ])
  for (const c of (courses?.docs || []) as Record<string, any>[]) {
    targets.set(String(c.id), { kind: 'Opleiding', title: c.title, owner: ownerName(c), adminHref: `/admin/collections/courses/${c.id}`, siteHref: null })
  }
  for (const w of (workspaces?.docs || []) as Record<string, any>[]) {
    targets.set(`workspace:${w.id}`, { kind: 'Werkruimte', title: w.title, owner: ownerName(w) || w.companyName || '', adminHref: `/admin/collections/workspaces/${w.id}`, siteHref: w.slug ? `/werkruimtes/${w.slug}` : null })
  }

  const rows = leads
    .map((l) => ({ lead: l, target: targets.get(String(l.payload_course_id)) }))
    .filter((r) => !filter || (filter === 'werkruimte' ? r.target?.kind === 'Werkruimte' : r.target?.kind !== 'Werkruimte'))

  const cell: React.CSSProperties = { padding: '10px 12px', borderBottom: '1px solid var(--theme-elevation-100)', verticalAlign: 'top', fontSize: 13, lineHeight: 1.5 }
  const tab = (value: string, label: string) => (
    <a href={value ? `/admin/aanvragen?soort=${value}` : '/admin/aanvragen'} style={{ padding: '6px 12px', borderRadius: 4, textDecoration: 'none', fontSize: 13, background: filter === value ? 'var(--theme-elevation-150)' : 'transparent', color: 'var(--theme-text)' }}>
      {label}
    </a>
  )

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={initPageResult.locale}
      params={params}
      payload={req.payload}
      permissions={initPageResult.permissions}
      searchParams={searchParams}
      user={req.user || undefined}
      visibleEntities={initPageResult.visibleEntities}
    >
      <Gutter>
        <h1 style={{ margin: '24px 0 4px' }}>Aanvragen</h1>
        <p style={{ margin: '0 0 16px', color: 'var(--theme-elevation-600)', fontSize: 13 }}>
          Alle contactaanvragen voor opleidingen en werkruimtes, nieuwste eerst (max. 500). Vacatures tellen niet mee: kandidaten mailen de plaatser rechtstreeks.
        </p>
        <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
          {tab('', 'Alle')}
          {tab('opleiding', 'Opleidingen')}
          {tab('werkruimte', 'Werkruimtes')}
        </div>
        {!supabaseConfigured() ? (
          <p>Supabase is niet geconfigureerd in deze omgeving, dus er zijn geen aanvragen te tonen.</p>
        ) : rows.length === 0 ? (
          <p>Nog geen aanvragen.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left' }}>
                  {['Datum', 'Voor', 'Aanbieder', 'Van', 'Bericht', 'Gelezen'].map((h) => (
                    <th key={h} style={{ ...cell, fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ lead, target }) => (
                  <tr key={lead.id}>
                    <td style={{ ...cell, whiteSpace: 'nowrap' }}>{new Date(lead.created_at).toLocaleString('nl-BE', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Brussels' })}</td>
                    <td style={cell}>
                      {target ? (
                        <>
                          <span style={{ color: 'var(--theme-elevation-600)' }}>{target.kind}: </span>
                          <a href={target.adminHref}>{target.title}</a>
                          {target.siteHref ? <> · <a href={target.siteHref} target="_blank" rel="noreferrer">site</a></> : null}
                        </>
                      ) : (
                        <span style={{ color: 'var(--theme-elevation-600)' }}>Verwijderd ({lead.payload_course_id})</span>
                      )}
                    </td>
                    <td style={cell}>{target?.owner || '—'}</td>
                    <td style={cell}>
                      {lead.name}
                      <br />
                      <a href={`mailto:${lead.email}`}>{lead.email}</a>
                    </td>
                    <td style={{ ...cell, maxWidth: 420, whiteSpace: 'pre-wrap' }}>{lead.message || ''}</td>
                    <td style={cell}>{lead.read ? 'Ja' : 'Nee'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Gutter>
    </DefaultTemplate>
  )
}
