import { getPayload } from 'payload'
import config from '@/payload.config'
import { SITE_URL } from './email'
import type { NewsletterData } from './email-content'
import type { EmailCard } from './email-layout'
import { getCourseCards, type CourseCardData } from './data'
import { getVacancyCards } from './vacancies'
import { getWorkspaceCards } from './workspaces'
import { addDays, startOfWeek } from './week'

const MAX = 4
const abs = (href: string) => `${SITE_URL}${href}`

const courseCard = (c: CourseCardData): EmailCard => ({ title: c.title, meta: [c.provider, c.location].filter(Boolean).join(' · '), price: c.price, url: abs(c.href), image: c.image })

type ReviewDoc = { rating: number; body: string; reviewerName: string; course?: { title?: string } | null; brand?: { name?: string } | null }

/** What is new in the seven days before `now`. "Top" = courses of Ultimate accounts, rotating weekly. */
export async function collectNewsletter(now = new Date()): Promise<NewsletterData> {
  const since = addDays(now, -7)
  const payload = await getPayload({ config: await config })
  const [ranked, recent, reviews, workspaces, vacancies] = await Promise.all([
    getCourseCards({ sort: 'relevant', limit: 60 }),
    getCourseCards({ sort: 'recent', newOnly: true, limit: 60 }),
    payload.find({
      collection: 'reviews',
      where: { and: [{ status: { equals: 'approved' } }, { rating: { greater_than_equal: 4 } }, { createdAt: { greater_than_equal: since.toISOString() } }] },
      sort: '-rating',
      limit: 3,
      depth: 1,
      overrideAccess: true,
    }),
    getWorkspaceCards(),
    getVacancyCards(),
  ])
  // getCourseCards falls back to sample data when the database is down: never mail that.
  if (ranked.isFallback || recent.isFallback) throw new Error('Courses unavailable')

  const newIds = await payload.find({
    collection: 'courses',
    where: { and: [{ status: { equals: 'published' } }, { createdAt: { greater_than_equal: since.toISOString() } }] },
    limit: 60,
    depth: 0,
    overrideAccess: true,
  })
  const newSlugs = new Set(newIds.docs.map((c) => c.slug))
  const top = ranked.cards.filter((c) => c.premium && !newSlugs.has(c.slug))
  const week = Math.floor(startOfWeek(now).getTime() / (7 * 86_400_000))
  const start = top.length ? (week * 3) % top.length : 0
  const isNew = (x: { publishedAt: string }) => new Date(x.publishedAt) >= since

  return {
    topCourses: [...top.slice(start), ...top.slice(0, start)].slice(0, 3).map(courseCard),
    newCourses: recent.cards.filter((c) => newSlugs.has(c.slug)).slice(0, MAX).map(courseCard),
    reviews: (reviews.docs as unknown as ReviewDoc[]).map((r) => ({
      text: r.body.length > 260 ? `${r.body.slice(0, 257).trim()}…` : r.body,
      by: [r.reviewerName, r.course?.title || r.brand?.name].filter(Boolean).join(' over '),
      rating: r.rating,
    })),
    workspaces: workspaces.filter(isNew).slice(0, MAX).map((w) => ({ title: w.title, meta: [w.companyName, w.city].filter(Boolean).join(' · '), price: [w.price, w.vatNote].filter(Boolean).join(' '), url: abs(w.href), image: w.image })),
    vacancies: vacancies.filter(isNew).slice(0, MAX).map((v) => ({ title: v.title, meta: [v.companyName, v.city].filter(Boolean).join(' · '), url: abs(v.href), image: v.logo })),
  }
}
