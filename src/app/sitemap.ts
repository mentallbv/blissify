import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { SITE_URL } from '@/lib/email'

/** /sitemap.xml: static pages plus every published course, vacature, werkruimte, profile and CMS page. */
export const dynamic = 'force-dynamic'

type Doc = { slug?: string | null; updatedAt?: string; category?: unknown }

const STATIC = [
  '', '/opleidingen', '/salons-professionals', '/merken-leveranciers', '/vacatures', '/werkruimtes',
  '/prijzen', '/abonnementen-tarieven', '/over-ons', '/veelgestelde-vragen',
  '/contact', '/klachten', '/modelhuurovereenkomst',
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL.replace(/\/$/, '')
  const entries: MetadataRoute.Sitemap = STATIC.map((p) => ({ url: `${base}${p}`, changeFrequency: 'weekly', priority: p === '' ? 1 : 0.7 }))
  const add = (path: string, d: Doc, priority = 0.6) =>
    entries.push({ url: `${base}${path}`, lastModified: d.updatedAt ? new Date(d.updatedAt) : undefined, priority })

  try {
    const payload = await getPayload({ config: await config })
    const find = (collection: string, where?: object, depth = 0) =>
      payload.find({ collection: collection as never, where: where as never, depth, limit: 0, pagination: false, select: depth ? undefined : ({ slug: true, updatedAt: true } as never) })
    const published = { status: { equals: 'published' } }
    const [courses, vacancies, workspaces, trainers, brands, categories, pages] = await Promise.all([
      find('courses', published, 1),
      find('vacancies', published),
      find('workspaces', published),
      find('trainers'),
      find('brands'),
      find('categories', { parent: { exists: false } }),
      find('pages'),
    ])
    for (const c of categories.docs as Doc[]) if (c.slug) add(`/opleidingen/${c.slug}`, c, 0.7)
    for (const c of courses.docs as Doc[]) {
      const cat = c.category && typeof c.category === 'object' ? (c.category as Doc).slug : null
      if (c.slug) add(`/opleidingen/${cat || 'overig'}/${c.slug}`, c, 0.8)
    }
    for (const v of vacancies.docs as Doc[]) if (v.slug) add(`/vacatures/${v.slug}`, v)
    for (const w of workspaces.docs as Doc[]) if (w.slug) add(`/werkruimtes/${w.slug}`, w)
    for (const t of trainers.docs as Doc[]) if (t.slug) add(`/salons-professionals/${t.slug}`, t)
    for (const b of brands.docs as Doc[]) if (b.slug) add(`/merken-leveranciers/${b.slug}`, b)
    for (const p of pages.docs as Doc[]) if (p.slug && p.slug !== 'home' && !STATIC.includes(`/${p.slug}`)) add(`/${p.slug}`, p, 0.5)
  } catch (err) {
    console.error('[sitemap] failed to load dynamic entries', err)
  }
  return entries
}
