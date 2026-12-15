import { getPayload } from 'payload'
import config from '@/payload.config'
import type { Course, Brand, Category, Media, Trainer } from '@/payload-types'
import { formatPrice, formatCardMeta, courseLocation } from './format'
import { publicMediaUrl } from './media'
import { hasVisibleCollaboration, visibleBrandsForTrainer, visibleTrainersForBrand } from './collaborations'
import { CATEGORY_CONTENT } from './categories'
import { mergeLocations, mergeLocationsByCountry, type CitiesByCountry } from './cities'
import type { MerkenGroup, MerkenFacets } from './merken-filters'
import {
  BRAND_PRICING_FALLBACK,
  PRICING_CATALOG_FALLBACK,
  PRICING_FALLBACK,
  type BillingSettings,
  type PricingCatalog,
  type PricingData,
} from './pricing'
import { tierForUser, type TierFeatures } from './tier-features'
import {
  FALLBACK_COURSES,
  FALLBACK_PROVIDERS,
  FALLBACK_BRANDS,
  CATEGORY_TILES,
  type FallbackCourse,
  type FallbackProvider,
} from './fallback'
import { courseBanner, getCourseFallbackBanner, DEFAULT_COURSE_BANNER } from '@/lib/course-banner'

export type CourseCardData = {
  slug: string
  href: string
  title: string
  category: string
  categorySlug: string
  provider: string
  providerSlug: string
  location: string
  price: string
  format: string
  image: string | null
  providerType: 'trainer' | 'brand'
  premium: boolean
  featured: boolean
}

export type ProviderCardData = {
  id?: number | string
  slug: string
  href: string
  name: string
  initial: string
  location: string
  speciality: string
  courseCount: number
  logo: string | null
  type?: 'trainer' | 'brand'
  /** Wide cover image (opleider profile, client round 2 #1.5). */
  cover?: string | null
  accentColor?: string | null
  /** Detail-page fields. Absent on card listings, which do not query them. */
  bio?: unknown
  specializations?: string[]
  province?: string
  online?: boolean
  website?: string
  email?: string
  phone?: string
  social?: { instagram?: string; facebook?: string; tiktok?: string; linkedin?: string }
  /** Co-branding (client #12): merken this opleider collaborates with. */
  collaboratingBrands?: { slug: string; name: string; logo: string | null }[]
  /** On a brand page: opleiders that collaborate with this merk. */
  collaboratingProviders?: { slug: string; name: string }[]
  /** Premium perk: badge on the public profile. */
  hasPremiumBadge?: boolean
}

const rel = <T extends { slug?: string; name?: string }>(v: number | T | null | undefined): T | null =>
  v && typeof v === 'object' ? (v as T) : null

const SPEC_LABELS: Record<string, string> = {
  massage: 'Massage',
  nagelstyliste: 'Nagelstyliste',
  schoonheid: 'Schoonheid',
  yoga: 'Yoga',
  voeding: 'Voeding',
  aromatherapie: 'Aromatherapie',
  reiki: 'Reiki',
  mindfulness: 'Mindfulness',
  'holistische-therapie': 'Holistische therapie',
  'persoonlijke-ontwikkeling': 'Persoonlijke ontwikkeling',
}
const specLabel = (v?: string | null): string => (v ? SPEC_LABELS[v] || v : 'Wellnessopleiding')

const mediaUrl = (m: number | Media | null | undefined): string | null =>
  m && typeof m === 'object' ? publicMediaUrl(m) : null

async function client() {
  return getPayload({ config: await config })
}

function fallbackCard(c: FallbackCourse): CourseCardData {
  return {
    slug: c.slug,
    href: `/opleidingen/${c.categorySlug}/${c.slug}`,
    title: c.title,
    category: c.category,
    categorySlug: c.categorySlug,
    provider: c.provider,
    providerSlug: c.providerSlug,
    location: c.location,
    price: c.price,
    format: c.format,
    image: null,
    providerType: 'trainer',
    premium: false,
    featured: false,
  }
}

function fallbackProvider(p: FallbackProvider): ProviderCardData {
  return {
    slug: p.slug,
    href: `/salons-professionals/${p.slug}`,
    name: p.name,
    initial: p.initial,
    location: p.location,
    speciality: p.speciality,
    courseCount: p.courseCount,
    logo: null,
  }
}

function toCard(c: Course, fallbackBanner: string = DEFAULT_COURSE_BANNER): CourseCardData {
  const cat = rel<Category>(c.category)
  const brand = rel<Brand>(c.brand)
  const trainer = c.trainer && typeof c.trainer === 'object' ? (c.trainer as Trainer) : null
  const categorySlug = cat?.slug || 'overig'
  const owner = (brand as { owner?: unknown } | null)?.owner || (trainer as { owner?: unknown } | null)?.owner
  const ownerUser = owner && typeof owner === 'object' ? owner as { role?: string; subscriptionTier?: string; brandTier?: string } : null
  const derivedPriority = ownerUser ? tierForUser(ownerUser).features.searchPriority : 0
  const priority = Number((c as Course & { tierPriority?: number }).tierPriority || derivedPriority)
  return {
    slug: c.slug,
    href: `/opleidingen/${categorySlug}/${c.slug}`,
    title: c.title,
    category: cat?.name || 'Opleiding',
    categorySlug,
    provider: brand?.name || trainer?.displayName || 'Blissify-opleider',
    providerSlug: brand?.slug || trainer?.slug || '',
    location: courseLocation(c),
    price: formatPrice(c.price),
    format: formatCardMeta(c),
    image: courseBanner(c.coverImage, fallbackBanner),
    providerType: brand ? 'brand' : 'trainer',
    premium: priority >= 3,
    featured: Boolean(c.featured),
  }
}

/** Published course cards, optionally limited / filtered by category slug and city. */
export type CourseSort = 'relevant' | 'price-asc' | 'recent'

export type CourseFilters = {
  limit?: number
  page?: number
  categorySlug?: string
  /** Several categories at once (course SEO landing pages); each includes its subcategories. */
  categorySlugs?: string[]
  city?: string
  format?: string // online | fysiek | hybride
  /** Type opleiding (client round 2 #3.7). */
  courseType?: string
  certificate?: boolean // Certificaat wordt door de aanbieder uitgereikt
  certificationTypes?: string[]
  priceMin?: number
  priceMax?: number
  keyword?: string
  providerType?: 'trainer' | 'brand'
  targetAudiences?: string[]
  practical?: string[]
  /** Course country: 'be' or 'nl' (client round 2 #3.6). */
  land?: 'be' | 'nl'
  noOwnModel?: boolean
  privateOneToOne?: boolean
  focus?: string[]
  kinds?: string[]
  languages?: string[]
  popular?: boolean
  free?: boolean
  newOnly?: boolean
  sort?: CourseSort
}

// "Meest relevant" approximates subscription-tier priority via featured flags,
// since courses carry no denormalised tier field (see note in getCoursePageData).
const SORT_MAP: Record<CourseSort, string | string[]> = {
  relevant: ['-tierPriority', '-featured', '-createdAt'],
  'price-asc': 'price.amount',
  recent: '-createdAt',
}

export async function getCourseCards(opts: CourseFilters = {}): Promise<{
  cards: CourseCardData[]
  total: number
  isFallback: boolean
}> {
  const fb = await getCourseFallbackBanner() // item 4: course banner fallback
  try {
    const payload = await client()
    const and: Record<string, unknown>[] = [{ status: { equals: 'published' } }]

    if (opts.categorySlug) {
      const cat = await payload.find({ collection: 'categories', where: { slug: { equals: opts.categorySlug } }, limit: 1 })
      const id = cat.docs[0]?.id
      if (id) {
        const children = await payload.find({
          collection: 'categories',
          where: { parent: { equals: id } },
          limit: 200,
          depth: 0,
        })
        const ids = [id, ...children.docs.map((child) => child.id)]
        and.push({ category: { in: ids } })
      }
      else and.push({ category: { equals: -1 } }) // unknown category -> no matches
    }
    if (opts.categorySlugs) {
      const cats = opts.categorySlugs.length
        ? await payload.find({ collection: 'categories', where: { slug: { in: opts.categorySlugs } }, limit: 200, depth: 0 })
        : { docs: [] as { id: number }[] }
      const ids = cats.docs.map((c) => c.id)
      const children = ids.length ? await payload.find({ collection: 'categories', where: { parent: { in: ids } }, limit: 500, depth: 0 }) : { docs: [] as { id: number }[] }
      const all = [...ids, ...children.docs.map((c) => c.id)]
      and.push(all.length ? { category: { in: all } } : { category: { equals: -1 } })
    }
    if (opts.city) and.push({ 'location.city': { equals: opts.city } })
    if (opts.land) and.push({ 'location.country': { equals: opts.land } })
    // A "Beide" (hybride) course matches both Online and Op locatie (client round 2 #2.9).
    if (opts.format) and.push({ format: { in: opts.format === 'hybride' ? ['hybride'] : [opts.format, 'hybride'] } })
    if (opts.courseType) and.push({ courseType: { equals: opts.courseType } })
    if (opts.certificate) and.push({ certificate: { equals: true } })
    if (opts.certificationTypes?.length) and.push({ certificationTypes: { in: opts.certificationTypes } })
    if (typeof opts.priceMin === 'number') and.push({ 'price.amount': { greater_than_equal: opts.priceMin } })
    if (typeof opts.priceMax === 'number') and.push({ 'price.amount': { less_than_equal: opts.priceMax } })
    if (opts.keyword) {
      and.push({
        // Also match the opleider/merk name so a provider can be found by name
        // from the hero search (client round 2 #1.3).
        or: [
          { title: { like: opts.keyword } },
          { shortDescription: { like: opts.keyword } },
          { 'trainer.displayName': { like: opts.keyword } },
          { 'brand.name': { like: opts.keyword } },
          // Trefwoorden count too (client round 2 #2.10).
          { tags: { like: opts.keyword } },
        ],
      })
    }
    if (opts.providerType === 'brand') and.push({ brand: { exists: true } })
    if (opts.providerType === 'trainer') and.push({ trainer: { exists: true } })
    if (opts.targetAudiences?.length) and.push({ targetAudience: { in: opts.targetAudiences } })
    // Praktisch options are OR'ed: a course matches any ticked option. Two of
    // them read other course fields (client round 2 #3.8).
    const practicalOr: Record<string, unknown>[] = []
    if (opts.practical?.length) practicalOr.push({ practical: { in: opts.practical } })
    if (opts.noOwnModel) practicalOr.push({ modelRequired: { equals: 'no' } })
    if (opts.privateOneToOne) practicalOr.push({ 'participants.privateOneToOne': { equals: true } })
    if (practicalOr.length) and.push(practicalOr.length === 1 ? practicalOr[0] : { or: practicalOr })
    if (opts.focus?.length) and.push({ focus: { in: opts.focus } })
    if (opts.kinds?.length) and.push({ kinds: { in: opts.kinds } })
    if (opts.languages?.length) and.push({ language: { in: opts.languages } })
    if (opts.popular) and.push({ popular: { equals: true } })
    if (opts.free) and.push({ 'price.isFree': { equals: true } })
    if (opts.newOnly) {
      const since = new Date(Date.now() - 30 * 86400000).toISOString()
      and.push({ createdAt: { greater_than_equal: since } })
    }

    const res = await payload.find({
      collection: 'courses',
      where: { and } as never,
      limit: opts.limit || 24,
      page: opts.page || 1,
      depth: 2,
      sort: SORT_MAP[opts.sort || 'relevant'] as never,
    })
    return { cards: res.docs.map((c) => toCard(c, fb)), total: res.totalDocs, isFallback: false }
  } catch {
    // Fallback (DB unreachable): filter the illustrative dataset best-effort.
    let list = FALLBACK_COURSES
    if (opts.categorySlug) list = list.filter((c) => c.categorySlug === opts.categorySlug)
    if (opts.city) {
      const cityLc = opts.city.toLowerCase()
      list = list.filter((c) => c.location.toLowerCase() === cityLc)
    }
    if (opts.keyword) {
      const k = opts.keyword.toLowerCase()
      list = list.filter((c) => c.title.toLowerCase().includes(k))
    }
    const cards = list.map(fallbackCard)
    return { cards: opts.limit ? cards.slice(0, opts.limit) : cards, total: cards.length, isFallback: true }
  }
}

export type CourseFilterOptions = {
  categories: { slug: string; name: string; parentSlug: string | null }[]
  /** Published-course counts per category slug (a main rolls up its subs). */
  categoryCounts: Record<string, number>
  cities: string[]
  /** Locatie dropdown, grouped by country (client round 2 #3.6). */
  citiesByCountry: CitiesByCountry
  /** Published courses per Locatie option value ("be:Gent", "land:nl", "Online"); round 5 #5.1. */
  locationCounts?: Record<string, number>
  priceMin: number
  priceMax: number
}

/** Live select options for the course filters: categories, distinct cities, price bounds. */
export async function getCourseFilterOptions(): Promise<CourseFilterOptions> {
  try {
    const payload = await client()
    const [cats, courses] = await Promise.all([
      // depth 1 so `parent` resolves to the full category (with its slug); at
      // depth 0 parent is only an id and parentSlug collapses to null, which
      // flattens the hierarchical (hoofd -> sub) course filter into one long
      // alphabetical list.
      payload.find({ collection: 'categories', limit: 200, depth: 1, sort: 'name' }),
      payload.find({ collection: 'courses', where: { status: { equals: 'published' } } as never, limit: 500, depth: 0 }),
    ])
    // Maps for rolling course counts up to the main category.
    const idToSlug = new Map<number, string>()
    const idToMainSlug = new Map<number, string>()
    for (const c of cats.docs) idToSlug.set(c.id as number, c.slug)
    for (const c of cats.docs) {
      const parent = (c as { parent?: { slug?: string } | number }).parent
      idToMainSlug.set(c.id as number, !parent ? c.slug : typeof parent === 'object' ? parent.slug || c.slug : idToSlug.get(parent) || c.slug)
    }
    const categoryCounts: Record<string, number> = {}
    const cities = new Set<string>()
    const liveByCountry = { be: [] as string[], nl: [] as string[] }
    const locationCounts: Record<string, number> = {}
    const bump = (k: string) => { locationCounts[k] = (locationCounts[k] || 0) + 1 }
    let min = Infinity
    let max = 0
    courses.docs.forEach((c) => {
      const loc = (c as Course).location as { city?: string | null; country?: string | null } | undefined
      const city = loc?.city
      if (city) {
        cities.add(city)
        const land = loc?.country === 'nl' ? 'nl' : 'be'
        liveByCountry[land].push(city)
        if (city.trim().toLowerCase() === 'online') bump('Online')
        else {
          bump(`${land}:${city.trim()}`)
          bump(`land:${land}`)
        }
      }
      const amt = (c as Course).price?.amount
      if (typeof amt === 'number' && amt > 0) {
        if (amt < min) min = amt
        if (amt > max) max = amt
      }
      const catRel = (c as { category?: number | { id: number } }).category
      const catId = typeof catRel === 'object' ? catRel?.id : catRel
      if (catId) {
        const exact = idToSlug.get(catId as number)
        const main = idToMainSlug.get(catId as number)
        if (exact) categoryCounts[exact] = (categoryCounts[exact] || 0) + 1
        if (main && main !== exact) categoryCounts[main] = (categoryCounts[main] || 0) + 1
      }
    })
    return {
      categories: cats.docs.map((c) => ({
        slug: c.slug,
        name: c.name,
        parentSlug: c.parent && typeof c.parent === 'object' ? c.parent.slug : null,
      })),
      categoryCounts,
      cities: mergeLocations(Array.from(cities)),
      citiesByCountry: mergeLocationsByCountry(liveByCountry),
      locationCounts,
      // A multiple of the slider step (50), so the slider can reach priceMax exactly.
      priceMin: Number.isFinite(min) ? Math.floor(min / 50) * 50 : 0,
      // Client round 2 #3.11: the slider runs to at least €2.500 (some
      // specialised courses are expensive), rounded up to a step of 50.
      priceMax: Math.max(2500, Math.ceil(max / 50) * 50),
    }
  } catch {
    return {
      categories: CATEGORY_TILES.map((c) => ({ slug: c.slug, name: c.name, parentSlug: null })),
      categoryCounts: {},
      cities: mergeLocations(),
      citiesByCountry: mergeLocationsByCountry(),
      priceMin: 0,
      priceMax: 2500,
    }
  }
}

export async function getCourseBySlug(slug: string): Promise<{ course: Course | null; isFallback: boolean }> {
  try {
    const payload = await client()
    const res = await payload.find({
      collection: 'courses',
      where: { slug: { equals: slug }, status: { equals: 'published' } } as never,
      limit: 1,
      depth: 2,
    })
    if (res.docs.length === 0) return { course: null, isFallback: true }
    return { course: res.docs[0], isFallback: false }
  } catch {
    return { course: null, isFallback: true }
  }
}

/**
 * Index that ties opleiders (trainers) to the course category taxonomy so the
 * /opleiders "Specialisatie" filter can use the SAME category list as the
 * courses (client feedback #3). A trainer "specialises" in a main category when
 * they have at least one published course in that category or one of its
 * subcategories.
 *
 * Returns the 13 main categories (for the filter options), a map of
 * trainerId -> set of main-category slugs, and the reverse counts per main
 * category (for the facet numbers in the filter bar).
 */
type TrainerCategoryIndex = {
  mainCategories: { value: string; label: string }[]
  /** Full taxonomy (mains + subs) as picker options; subs carry their main as `group`. */
  allCategories: { value: string; label: string; group?: string }[]
  /** trainerId -> every category slug it covers (the exact course category AND its main). */
  trainerSlugs: Map<number, Set<string>>
  /** brandId -> every category slug it covers via its published courses. */
  brandSlugs: Map<number, Set<string>>
  /** unique-provider (trainer + brand) counts per slug (main and sub). */
  counts: Record<string, number>
}

async function getTrainerCategoryIndex(): Promise<TrainerCategoryIndex> {
  const payload = await client()
  const [cats, courses] = await Promise.all([
    payload.find({ collection: 'categories', limit: 300, depth: 1 }),
    payload.find({ collection: 'courses', where: { status: { equals: 'published' } } as never, limit: 1000, depth: 0 }),
  ])

  // id -> slug, and id -> MAIN (root) slug. A root maps to itself; a subcategory
  // maps to its parent's slug.
  const idToSlug = new Map<number, string>()
  const idToMainSlug = new Map<number, string>()
  const mainLabelBySlug = new Map<string, string>()
  const mainCategories: { value: string; label: string }[] = []
  for (const c of cats.docs) {
    idToSlug.set(c.id as number, c.slug)
    const parent = (c as { parent?: unknown }).parent
    if (!parent) {
      idToMainSlug.set(c.id as number, c.slug)
      mainLabelBySlug.set(c.slug, c.name)
      mainCategories.push({ value: c.slug, label: c.name })
    }
  }
  const allCategories: { value: string; label: string; group?: string }[] = []
  for (const c of cats.docs) {
    const parent = (c as { parent?: { id?: number; slug?: string; name?: string } | number }).parent
    if (parent) {
      const parentSlug = typeof parent === 'object' ? parent.slug : idToMainSlug.get(parent)
      if (parentSlug) idToMainSlug.set(c.id as number, parentSlug)
      allCategories.push({ value: c.slug, label: c.name, group: parentSlug ? mainLabelBySlug.get(parentSlug) : undefined })
    } else {
      allCategories.push({ value: c.slug, label: c.name })
    }
  }
  mainCategories.sort((a, b) => a.label.localeCompare(b.label, 'nl-BE'))
  allCategories.sort((a, b) => a.label.localeCompare(b.label, 'nl-BE'))

  const trainerSlugs = new Map<number, Set<string>>()
  const brandSlugs = new Map<number, Set<string>>()
  // Count unique providers (trainers AND brands) per slug; namespace the ids so
  // a trainer and a brand with the same numeric id don't collide.
  const counted = new Map<string, Set<string>>()
  const addCount = (slug: string, key: string) => {
    if (!counted.has(slug)) counted.set(slug, new Set())
    counted.get(slug)!.add(key)
  }
  const indexCourse = (ownerId: number, target: Map<number, Set<string>>, ns: string, categoryId: number) => {
    const exactSlug = idToSlug.get(categoryId)
    const mainSlug = idToMainSlug.get(categoryId)
    if (!target.has(ownerId)) target.set(ownerId, new Set())
    const set = target.get(ownerId)!
    if (exactSlug) { set.add(exactSlug); addCount(exactSlug, `${ns}:${ownerId}`) }
    if (mainSlug && mainSlug !== exactSlug) { set.add(mainSlug); addCount(mainSlug, `${ns}:${ownerId}`) }
  }
  for (const course of courses.docs as unknown as { trainer?: number | { id: number } | null; brand?: number | { id: number } | null; category?: number | { id: number } | null }[]) {
    const categoryId = typeof course.category === 'object' ? course.category?.id : course.category
    if (!categoryId) continue
    const trainerId = typeof course.trainer === 'object' ? course.trainer?.id : course.trainer
    const brandId = typeof course.brand === 'object' ? course.brand?.id : course.brand
    if (trainerId) indexCourse(trainerId as number, trainerSlugs, 't', categoryId as number)
    if (brandId) indexCourse(brandId as number, brandSlugs, 'b', categoryId as number)
  }

  const counts: Record<string, number> = {}
  for (const [slug, ids] of counted) counts[slug] = ids.size

  return { mainCategories, allCategories, trainerSlugs, brandSlugs, counts }
}

/** Opleiders = trainers. Maps a trainer doc to the shared provider-card shape. */
const HERKOMST_TO_LAND: Record<string, string> = { belgisch: 'be', nederlands: 'nl' }

/** All brands as {value,label} options — for the co-branding picker (client #12). */
export async function getBrandOptions(): Promise<{ value: number; label: string }[]> {
  try {
    const payload = await client()
    const res = await payload.find({ collection: 'brands', limit: 500, depth: 0, sort: 'name' })
    return res.docs.map((b) => ({ value: b.id as number, label: b.name }))
  } catch {
    return []
  }
}

export async function getProviderCards(
  opts: { limit?: number; specialisatie?: string; specialisaties?: string[]; city?: string; land?: string; q?: string } | number = {},
): Promise<{ cards: ProviderCardData[]; isFallback: boolean }> {
  // Back-compat: a number used to mean `limit`.
  const o = typeof opts === 'number' ? { limit: opts } : opts
  const limit = o.limit
  // Specialisatie now maps to the course category taxonomy (client #3): accept a
  // multi list, falling back to the legacy single param.
  const specSlugs = (o.specialisaties && o.specialisaties.length ? o.specialisaties : o.specialisatie ? [o.specialisatie] : []).filter(Boolean)
  try {
    const payload = await client()
    const and: Record<string, unknown>[] = []
    if (o.city) and.push({ 'location.city': { equals: o.city } })
    // Name search (client round 2 #1.3): match the opleider's (company) name.
    if (o.q) and.push({ displayName: { like: o.q } })
    const [res, index] = await Promise.all([
      payload.find({
        collection: 'trainers',
        where: (and.length ? { and } : undefined) as never,
        limit: limit || 24,
        depth: 1,
      }),
      getTrainerCategoryIndex(),
    ])
    // Filter by specialisatie in memory: a trainer matches when any selected
    // main category is among the categories it teaches (derived from courses).
    const land = o.land === 'be' || o.land === 'nl' ? o.land : undefined
    let filtered = specSlugs.length
      ? res.docs.filter((t) => {
          const slugs = index.trainerSlugs.get(t.id as number)
          return slugs ? specSlugs.some((s) => slugs.has(s)) : false
        })
      : res.docs
    // Country filter (client #11); a trainer without a set country counts as België.
    if (land) filtered = filtered.filter((t) => ((t.location as { country?: string } | undefined)?.country || 'be') === land)
    const mainLabel = new Map(index.mainCategories.map((m) => [m.value, m.label]))
    const trainerCards: ProviderCardData[] = await Promise.all(
      filtered.map(async (t) => {
        const courses = await payload.count({
          collection: 'courses',
          where: { trainer: { equals: t.id }, status: { equals: 'published' } } as never,
        })
        const slugs = index.trainerSlugs.get(t.id as number)
        const firstMain = slugs ? [...slugs].map((s) => mainLabel.get(s)).find(Boolean) : undefined
        return {
          slug: t.slug,
          href: `/salons-professionals/${t.slug}`,
          name: t.displayName,
          initial: t.displayName[0],
          location: t.location?.city || 'België',
          speciality: firstMain || specLabel(t.specializations?.[0]),
          courseCount: courses.totalDocs,
          logo: mediaUrl(t.photo),
          type: 'trainer' as const,
        }
      }),
    )

    // Brands that offer courses also belong in the opleiders list (client #10):
    // they teach, so they appear here with their merk profile. Brands have no
    // city, so a city filter excludes them.
    const HERKOMST_LABEL: Record<string, string> = { belgisch: 'België', nederlands: 'Nederland', europees: 'Europa', internationaal: 'Internationaal' }
    let brandCards: ProviderCardData[] = []
    if (!o.city) {
      const brandRes = await payload.find({
        collection: 'brands',
        where: (o.q ? { name: { like: o.q } } : undefined) as never,
        limit: 200,
        depth: 1,
      })
      const brandFiltered = brandRes.docs.filter((b) => {
        const slugs = index.brandSlugs.get(b.id as number)
        if (!slugs) return false // only brands with ≥1 published course
        if (specSlugs.length && !specSlugs.some((s) => slugs.has(s))) return false
        if (land && HERKOMST_TO_LAND[(b as { herkomst?: string }).herkomst || ''] !== land) return false
        return true
      })
      brandCards = await Promise.all(
        brandFiltered.map(async (b) => {
          const courses = await payload.count({
            collection: 'courses',
            where: { brand: { equals: b.id }, status: { equals: 'published' } } as never,
          })
          const slugs = index.brandSlugs.get(b.id as number)
          const firstMain = slugs ? [...slugs].map((s) => mainLabel.get(s)).find(Boolean) : undefined
          return {
            slug: b.slug,
            href: `/merken-leveranciers/${b.slug}`,
            name: b.name,
            initial: b.name[0],
            location: HERKOMST_LABEL[(b as { herkomst?: string }).herkomst || ''] || 'België',
            speciality: firstMain || 'Merk & Leverancier',
            courseCount: courses.totalDocs,
            logo: mediaUrl((b as { logo?: number | Media | null }).logo),
            type: 'brand' as const,
          }
        }),
      )
    }

    const cards = [...trainerCards, ...brandCards]
    if (cards.length === 0 && and.length === 0 && specSlugs.length === 0 && !land) throw new Error('empty')
    return { cards: limit ? cards.slice(0, limit) : cards, isFallback: false }
  } catch {
    const cards = FALLBACK_PROVIDERS.map(fallbackProvider)
    return { cards: limit ? cards.slice(0, limit) : cards, isFallback: true }
  }
}

export async function getProviderBySlug(
  slug: string,
): Promise<{ provider: ProviderCardData | null; courses: CourseCardData[]; isFallback: boolean }> {
  const fb = await getCourseFallbackBanner() // item 4: course banner fallback
  try {
    const payload = await client()
    const res = await payload.find({ collection: 'trainers', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
    if (res.docs.length === 0) throw new Error('empty')
    const t = res.docs[0]
    const courses = await payload.find({
      collection: 'courses',
      where: { trainer: { equals: t.id }, status: { equals: 'published' } } as never,
      depth: 1,
      limit: 12,
    })

    // Specialisaties = the main categories of this profile's published courses
    // (client taxonomy); the old free `specializations` list is only a fallback.
    const index = await getTrainerCategoryIndex()
    const mainLabel = new Map(index.mainCategories.map((m) => [m.value, m.label]))
    const mainSpecs = [...(index.trainerSlugs.get(t.id as number) || [])].map((s) => mainLabel.get(s)).filter((l): l is string => Boolean(l))
    const specs = mainSpecs.length ? mainSpecs : (t.specializations || []).map((spec) => specLabel(spec))

    const ownerRel = (t as { owner?: unknown }).owner
    const ownerId = ownerRel && typeof ownerRel === 'object' ? (ownerRel as { id?: number | string }).id : ownerRel
    const owner = ownerId
      ? await payload.findByID({ collection: 'users', id: ownerId as never, depth: 0, overrideAccess: true }).catch(() => null)
      : null
    const ownerFeatures = tierForUser((owner || { role: 'trainer' }) as never).features
    const rawAccent = (t as { profileAccentColor?: string | null }).profileAccentColor || ''
    const accentColor = /^#[0-9a-f]{6}$/i.test(rawAccent) ? rawAccent : null

    return {
      provider: {
        id: t.id,
        slug: t.slug,
        href: `/salons-professionals/${t.slug}`,
        name: t.displayName,
        initial: t.displayName[0],
        location: t.location?.city || 'België',
        speciality: specs[0] || 'Wellnessopleiding',
        courseCount: courses.totalDocs,
        logo: mediaUrl(t.photo),
        cover: mediaUrl((t as { coverImage?: number | Media | null }).coverImage),
        // Both are paid perks (Medium: branding, Premium: badge), so they are
        // resolved from the owning account's tier rather than the profile alone.
        accentColor: ownerFeatures.hasProfileBranding ? accentColor : null,
        hasPremiumBadge: ownerFeatures.hasPremiumBadge,
        bio: t.bio,
        specializations: specs,
        province: t.location?.province || '',
        online: Boolean(t.location?.online),
        website: t.website || '',
        email: t.email || '',
        phone: t.phone || '',
        social: {
          instagram: t.social?.instagram || '',
          facebook: t.social?.facebook || '',
          tiktok: (t.social as { tiktok?: string } | undefined)?.tiktok || '',
          linkedin: t.social?.linkedin || '',
        },
        // Approved collaborations with a brand that is still Partner Ultimate (client round 2, section 5).
        collaboratingBrands: (await visibleBrandsForTrainer(payload, t.id)).map((b) => ({ slug: b.slug, name: b.name, logo: b.logo })),
      },
      courses: courses.docs.map((c) => toCard(c, fb)),
      isFallback: false,
    }
  } catch {
    const fp = FALLBACK_PROVIDERS.find((p) => p.slug === slug)
    if (!fp) return { provider: null, courses: [], isFallback: true }
    const courses = FALLBACK_COURSES.filter((c) => c.providerSlug === slug).map(fallbackCard)
    return { provider: fallbackProvider(fp), courses, isFallback: true }
  }
}

// ── Homepage exposure sections (B3/B4/B5) ───────────────────────────────────
// Tier-gated: only courses owned by accounts with a "homepage exposure" perk.
//   - Premium (subscriptionTier premium)
//   - Brand Partner Professional / Premium (brandTier), Premium weighted first
const relId = (v: unknown): string => (v && typeof v === 'object' ? String((v as { id?: unknown }).id) : String(v))

export type HomepageCategorySection = { slug: string; name: string; courses: CourseCardData[] }

const DEFAULT_OPLEIDER_TIERS = ['premium']
const DEFAULT_BRAND_TIERS = ['partner_premium']

export async function getHomepageSections(): Promise<{
  brandCourses: CourseCardData[]
  opleiderCourses: CourseCardData[]
}> {
  const fb = await getCourseFallbackBanner() // item 4: course banner fallback
  const empty = { brandCourses: [], opleiderCourses: [] }
  try {
    const payload = await client()

    // Eligibility is admin-configurable via the Subscription Settings global.
    let opleiderTiers = DEFAULT_OPLEIDER_TIERS
    let brandTiers = DEFAULT_BRAND_TIERS
    try {
      const settings = (await payload.findGlobal({ slug: 'subscription-settings' as never })) as {
        homepageOpleiderTiers?: string[]
        homepageBrandTiers?: string[]
      }
      if (settings?.homepageOpleiderTiers?.length) opleiderTiers = settings.homepageOpleiderTiers
      if (settings?.homepageBrandTiers?.length) brandTiers = settings.homepageBrandTiers
    } catch {
      /* global not created yet -> defaults */
    }

    const [trainersRes, brandsRes] = await Promise.all([
      payload.find({ collection: 'trainers', depth: 1, limit: 500 }),
      payload.find({ collection: 'brands', depth: 1, limit: 500 }),
    ])
    const ownerTier = (o: unknown, key: 'subscriptionTier' | 'brandTier'): string | undefined =>
      o && typeof o === 'object' ? (o as Record<string, string | undefined>)[key] : undefined

    const eligibleTrainerIds = (trainersRes.docs as { id: number; owner?: unknown }[])
      .filter((t) => opleiderTiers.includes(ownerTier(t.owner, 'subscriptionTier') || ''))
      .map((t) => t.id)
    const eligibleBrandIds = (brandsRes.docs as { id: number; owner?: unknown }[])
      .filter((b) => brandTiers.includes(ownerTier(b.owner, 'brandTier') || ''))
      .map((b) => b.id)
    // Homepage rotation (plan perk "Uitgelicht op de homepage via rotatie"):
    // every published course of an eligible account is in the pool, no manual
    // flag needed. Admin-flagged `featured` courses go first; the rest is
    // shuffled per request, at most two per account so one provider cannot fill
    // the whole row.
    const rotate = (docs: Course[], ownerOf: (c: Course) => string): CourseCardData[] => {
      const shuffled = [...docs].sort(() => Math.random() - 0.5)
      shuffled.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
      const perOwner = new Map<string, number>()
      const picked: Course[] = []
      for (const c of shuffled) {
        const owner = ownerOf(c)
        const n = perOwner.get(owner) || 0
        if (n >= 2) continue
        perOwner.set(owner, n + 1)
        picked.push(c)
        if (picked.length === 6) break
      }
      return picked.map((c) => toCard(c, fb))
    }

    // Section 2 - Merken & Leveranciers only
    let brandCourses: CourseCardData[] = []
    if (eligibleBrandIds.length) {
      const res = await payload.find({
        collection: 'courses',
        where: { and: [{ status: { equals: 'published' } }, { brand: { in: eligibleBrandIds } }] } as never,
        depth: 2,
        limit: 200,
      })
      brandCourses = rotate(res.docs as Course[], (c) => relId(c.brand))
    }

    // Section 3 - individual Opleiders only
    let opleiderCourses: CourseCardData[] = []
    if (eligibleTrainerIds.length) {
      const res = await payload.find({
        collection: 'courses',
        where: { and: [{ status: { equals: 'published' } }, { trainer: { in: eligibleTrainerIds } }] } as never,
        depth: 2,
        limit: 200,
      })
      opleiderCourses = rotate(res.docs as Course[], (c) => relId(c.trainer))
    }

    return { brandCourses, opleiderCourses }
  } catch {
    return empty
  }
}

export type BrandCardData = {
  id?: number | string
  slug: string
  href: string
  name: string
  initial: string
  sector: string
  providerCount: number
  courseCount: number
  logo: string | null
  cover?: string | null
  about?: string
  /** Raw Lexical for the detail page; `about` is the flattened card version. */
  description?: unknown
  /** Paid perks, resolved from the owning account's tier. */
  accentColor?: string | null
  hasPremiumBadge?: boolean
  website?: string | null
  email?: string | null
  partnerType?: string | null
  origin?: string | null
  social?: { instagram?: string | null; facebook?: string | null; tiktok?: string | null }
  gallery?: { image: string; caption?: string | null }[]
  localPartners?: { name: string; country: string; website?: string | null }[]
}

function richTextToPlainText(value: unknown): string {
  const root = (value as { root?: { children?: unknown[] } } | null)?.root
  if (!root?.children) return ''
  const parts: string[] = []
  const walk = (nodes: unknown[]) => {
    for (const raw of nodes) {
      const node = raw as { text?: string; children?: unknown[] }
      if (node.text) parts.push(node.text)
      if (node.children) walk(node.children)
    }
  }
  walk(root.children)
  return parts.join(' ').trim()
}

export type MerkenFilters = {
  q?: string
  producttype?: string[]
  typePartner?: string
  herkomst?: string
  filosofie?: string[]
  extra?: string[]
}

export async function getBrandCards(opts: MerkenFilters = {}): Promise<{ cards: BrandCardData[]; isFallback: boolean }> {
  try {
    const payload = await client()
    const and: Record<string, unknown>[] = []
    if (opts.q) and.push({ name: { like: opts.q } })
    if (opts.producttype?.length) and.push({ productType: { in: opts.producttype } })
    if (opts.typePartner) and.push({ typePartner: { equals: opts.typePartner } })
    if (opts.herkomst) and.push({ herkomst: { equals: opts.herkomst } })
    if (opts.filosofie?.length) and.push({ tags: { in: opts.filosofie } })
    if (opts.extra?.includes('top-beoordeeld')) and.push({ topRated: { equals: true } })
    const hasFilters = and.length > 0 || Boolean(opts.extra?.length)
    const newest = opts.extra?.includes('nieuw')

    const res = await payload.find({
      collection: 'brands',
      where: (and.length ? { and } : undefined) as never,
      sort: newest ? '-createdAt' : undefined,
      limit: 48,
      depth: 1,
    })
    if (res.docs.length === 0 && !hasFilters) throw new Error('empty')
    let cards = await Promise.all(
      res.docs.map(async (b) => {
        const courses = await payload.count({
          collection: 'courses',
          where: { brand: { equals: b.id }, status: { equals: 'published' } } as never,
        })
        const trainers = await payload.count({
          collection: 'trainers',
          where: { brand: { equals: b.id } } as never,
        })
        return {
          slug: b.slug,
          href: `/merken-leveranciers/${b.slug}`,
          name: b.name,
          initial: b.name[0],
          sector: (b.tags && b.tags[0]) || 'Wellnessmerk',
          providerCount: trainers.totalDocs,
          courseCount: courses.totalDocs,
          logo: mediaUrl(b.logo),
          website: b.website,
          // Ultimate (Partner Ultimate) brands rotate on the homepage.
          hasPremiumBadge: b.owner && typeof b.owner === 'object' ? tierForUser({ ...(b.owner as object), role: 'brand' } as never).features.hasHomepageExposure : false,
        }
      }),
    )
    // "Alleen met opleidingen" is a post-filter (depends on live course counts).
    if (opts.extra?.includes('met-opleidingen')) cards = cards.filter((c) => c.courseCount > 0)
    return { cards, isFallback: false }
  } catch {
    return {
      cards: FALLBACK_BRANDS.map((b) => ({
        slug: b.slug,
        href: `/merken-leveranciers/${b.slug}`,
        name: b.name,
        initial: b.initial,
        sector: b.sector,
        providerCount: b.providerCount,
        courseCount: b.courseCount,
        logo: null,
        about: b.about,
        website: b.website || null,
      })),
      isFallback: true,
    }
  }
}

/** Live per-option counts for the Merken filter (e.g. "Vegan (32)"). */
export async function getMerkenFacets(): Promise<import('./merken-filters').MerkenFacets> {
  const facets: import('./merken-filters').MerkenFacets = {}
  try {
    const payload = await client()
    const res = await payload.find({ collection: 'brands', depth: 0, limit: 500 })
    const brands = res.docs as {
      id: number
      productType?: string[] | null
      typePartner?: string | null
      herkomst?: string | null
      tags?: string[] | null
      createdAt?: string
      topRated?: boolean | null
    }[]

    const inc = (group: string, value: string) => {
      facets[group] ||= {}
      facets[group][value] = (facets[group][value] || 0) + 1
    }
    const thirtyDaysAgo = Date.now() - 60 * 24 * 60 * 60 * 1000

    // brands that have >=1 published course (for "Alleen met opleidingen")
    const coursesRes = await payload.find({
      collection: 'courses',
      where: { and: [{ status: { equals: 'published' } }, { brand: { exists: true } }] } as never,
      depth: 0,
      limit: 1000,
    })
    const brandsWithCourses = new Set(
      (coursesRes.docs as { brand?: unknown }[]).map((c) => (c.brand && typeof c.brand === 'object' ? (c.brand as { id: number }).id : c.brand)).filter(Boolean).map(String),
    )

    for (const b of brands) {
      ;(b.productType || []).forEach((v) => inc('producttype', v))
      if (b.typePartner) inc('typePartner', b.typePartner)
      if (b.herkomst) inc('herkomst', b.herkomst)
      ;(b.tags || []).forEach((v) => inc('filosofie', v))
      if (brandsWithCourses.has(String(b.id))) inc('extra', 'met-opleidingen')
      if (b.createdAt && new Date(b.createdAt).getTime() >= thirtyDaysAgo) inc('extra', 'nieuw')
      if (b.topRated) inc('extra', 'top-beoordeeld')
    }
  } catch {
    // graceful: empty facets -> filter shows options without counts
  }
  return facets
}

export async function getBrandBySlug(
  slug: string,
): Promise<{ brand: BrandCardData | null; providers: ProviderCardData[]; collaboratingProviders: { slug: string; name: string }[]; courses: CourseCardData[]; isFallback: boolean }> {
  const fb = await getCourseFallbackBanner() // item 4: course banner fallback
  try {
    const payload = await client()
    const res = await payload.find({ collection: 'brands', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
    if (res.docs.length === 0) throw new Error('empty')
    const b = res.docs[0]
    const details = b as typeof b & {
      gallery?: { image?: number | Media | null; caption?: string | null }[]
      social?: { instagram?: string | null; facebook?: string | null; tiktok?: string | null }
      localPartners?: { name: string; country: string; website?: string | null }[]
    }
    const courses = await payload.find({
      collection: 'courses',
      where: { brand: { equals: b.id }, status: { equals: 'published' } } as never,
      depth: 1,
      limit: 12,
    })
    const trainers = await payload.find({ collection: 'trainers', where: { brand: { equals: b.id } } as never, depth: 1, limit: 12 })
    // Approved collaborations (client round 2, section 5); empty unless the brand is Partner Ultimate.
    const collaboratingProviders = (await visibleTrainersForBrand(payload, b.id)).map((t) => ({ slug: t.slug, name: t.name }))

    // Branding and the Premium badge are paid perks, resolved from the owning
    // account's tier rather than from the brand document alone.
    const brandOwnerRel = (b as { owner?: unknown }).owner
    const brandOwnerId = brandOwnerRel && typeof brandOwnerRel === 'object' ? (brandOwnerRel as { id?: number | string }).id : brandOwnerRel
    const brandOwner = brandOwnerId
      ? await payload.findByID({ collection: 'users', id: brandOwnerId as never, depth: 0, overrideAccess: true }).catch(() => null)
      : null
    const brandFeatures = tierForUser((brandOwner || { role: 'brand' }) as never).features
    const brandAccent = (b as { profileAccentColor?: string | null }).profileAccentColor || ''

    return {
      brand: {
        id: b.id,
        slug: b.slug,
        href: `/merken-leveranciers/${b.slug}`,
        name: b.name,
        initial: b.name[0],
        sector: (b.tags && b.tags[0]) || 'Wellnessmerk',
        providerCount: trainers.totalDocs,
        courseCount: courses.totalDocs,
        logo: mediaUrl(b.logo),
        cover: mediaUrl((b as { coverImage?: number | Media | null }).coverImage),
        about: richTextToPlainText(b.description),
        // Raw Lexical, so the detail page can render the brand's own formatting.
        description: b.description,
        accentColor: brandFeatures.hasProfileBranding && /^#[0-9a-f]{6}$/i.test(brandAccent) ? brandAccent : null,
        hasPremiumBadge: brandFeatures.hasPremiumBadge,
        website: b.website,
        email: b.email,
        partnerType: b.typePartner,
        origin: b.herkomst,
        social: details.social || {},
        gallery: (details.gallery || []).flatMap((item) => {
          const image = mediaUrl(item.image)
          return image ? [{ image, caption: item.caption }] : []
        }),
        localPartners: details.localPartners || [],
      },
      providers: trainers.docs.map((t) => ({
        slug: t.slug,
        href: `/salons-professionals/${t.slug}`,
        name: t.displayName,
        initial: t.displayName[0],
        location: t.location?.city || 'België',
        speciality: (t.specializations && t.specializations[0]) || 'Wellnessopleiding',
        courseCount: 0,
        logo: mediaUrl(t.photo),
      })),
      collaboratingProviders,
      courses: courses.docs.map((c) => toCard(c, fb)),
      isFallback: false,
    }
  } catch {
    const fb = FALLBACK_BRANDS.find((b) => b.slug === slug)
    if (!fb) return { brand: null, providers: [], collaboratingProviders: [], courses: [], isFallback: true }
    return {
      brand: {
        slug: fb.slug,
        href: `/merken-leveranciers/${fb.slug}`,
        name: fb.name,
        initial: fb.initial,
        sector: fb.sector,
        providerCount: fb.providerCount,
        courseCount: fb.courseCount,
        logo: null,
        about: fb.about,
        website: fb.website || null,
      },
      providers: FALLBACK_PROVIDERS.slice(0, 3).map(fallbackProvider),
      collaboratingProviders: [],
      courses: FALLBACK_COURSES.slice(0, 3).map(fallbackCard),
      isFallback: true,
    }
  }
}

export type CategoryLanding = {
  name: string
  metaTitle?: string
  metaDescription?: string
  h1: string
  heroIntro: string
  seoIntro: string
  section?: { title: string; body: string }
  faqs?: { q: string; a: string }[]
}

/** Category landing copy: DB `landing` fields first, falling back to the curated CATEGORY_CONTENT. */
export async function getCategoryLanding(slug: string): Promise<CategoryLanding | null> {
  const fb = (CATEGORY_CONTENT as Record<string, any>)[slug]
  let doc: { name?: string; landing?: Record<string, any> } | null = null
  try {
    const payload = await client()
    const res = await payload.find({ collection: 'categories', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
    doc = (res.docs[0] as unknown as { name?: string; landing?: Record<string, any> }) || null
  } catch {
    doc = null
  }
  if (!doc && !fb) return null

  const l = doc?.landing || {}
  const name = doc?.name || fb?.name || slug
  const section =
    l.sectionTitle && l.sectionBody
      ? { title: l.sectionTitle, body: l.sectionBody }
      : fb?.section || undefined
  const faqs =
    Array.isArray(l.faqs) && l.faqs.length
      ? l.faqs.map((f: { question: string; answer: string }) => ({ q: f.question, a: f.answer }))
      : fb?.faqs || undefined

  return {
    name,
    metaTitle: l.metaTitle || fb?.metaTitle,
    metaDescription: l.metaDescription || fb?.metaDescription,
    h1: l.h1 || fb?.h1 || `Opleiding ${name.toLowerCase()} in België`,
    heroIntro: l.heroIntro || fb?.heroIntro || '',
    seoIntro: l.seoIntro || fb?.seoIntro || '',
    section,
    faqs,
  }
}

function mapPricingAudience(raw: Record<string, any> | undefined, fallback: PricingData): PricingData {
  const cleanTrustCopy = (value: string) =>
    value
      .replace(/geverifieerde opleiders/gi, 'professionele opleiders')
      .replace(/geverifieerde aanbieders/gi, 'professionele aanbieders')
  const source = raw || {}
  // Ignore the retired pre-2.0 ladder if stale CMS data still exists. Current
  // plans remain editable in the CMS, but legacy names must never override the
  // Blissify 2.0 pricing required by the client.
  const sourceTiers = Array.isArray(source.tiers) ? source.tiers : []
  // The old ladder was Basis / Medium / Premium. "Premium" alone is a current
  // name again (copy 10/2026: Lite / Premium / Ultimate), so only Basis and
  // Medium mark stale data.
  const hasLegacyTierNames = sourceTiers.some((tier: Record<string, unknown>) =>
    ['basis', 'medium'].includes(String(tier.name || '').trim().toLowerCase()),
  )
  const withDefined = <T extends Record<string, unknown>>(base: T, values?: Record<string, unknown>): T =>
    ({ ...base, ...Object.fromEntries(Object.entries(values || {}).filter(([, value]) => value != null && value !== '')) }) as T
  const tiers = sourceTiers.length && !hasLegacyTierNames
    ? sourceTiers.map((t: Record<string, any>) => {
        const annualPrice = Number(t.annualPrice || String(t.price || '').replace(/[^\d]/g, ''))
        return {
          key: String(t.key || t.name || ''),
          name: t.name,
          tagline: t.tagline || '',
          annualPrice,
          monthlyPrice: t.monthlyPrice ? Number(t.monthlyPrice) : fallback.tiers.find((item) => item.key === t.key)?.monthlyPrice,
          price: `€ ${annualPrice.toLocaleString('nl-BE')}`,
          period: '/jaar',
          desc: t.desc || '',
          recommended: Boolean(t.recommended),
          features: Array.isArray(t.features)
            ? t.features.map((f: { feature?: string }) => f.feature).filter((f: unknown): f is string => Boolean(f))
            : [],
        }
      })
    : fallback.tiers
  const cmp = source.comparison || {}
  return {
    audience: fallback.audience,
    intro: withDefined(fallback.intro, source.intro),
    tiers,
    comparison: Array.isArray(cmp.rows) && cmp.rows.length
      ? { col1: cmp.col1 || fallback.comparison.col1, col2: cmp.col2 || fallback.comparison.col2, col3: cmp.col3 || fallback.comparison.col3, rows: cmp.rows }
      : fallback.comparison,
    bottomCta: withDefined(fallback.bottomCta, {
      ...source.bottomCta,
      body: cleanTrustCopy(source.bottomCta?.body || fallback.bottomCta.body),
    }),
  }
}

/** Both pricing ladders plus the shared billing rules. */
export async function getPricingCatalog(): Promise<PricingCatalog> {
  try {
    const payload = await client()
    const g = (await payload.findGlobal({ slug: 'pricing' as never })) as Record<string, any>
    const billingRaw = g?.billing || {}
    const billing: BillingSettings = {
      // Blissify 2.0 explicitly has no trial. Legacy CMS fields remain only
      // for schema compatibility and cannot re-enable it.
      trialEnabled: false,
      trialDays: 0,
      monthlyEnabled: billingRaw.monthlyEnabled ?? PRICING_CATALOG_FALLBACK.billing.monthlyEnabled,
      monthlyMarkupPercent: Number(billingRaw.monthlyMarkupPercent ?? PRICING_CATALOG_FALLBACK.billing.monthlyMarkupPercent),
      monthlyCommitment: 'cancel_anytime',
    }
    const legacyOpleiders = g?.opleiders?.tiers?.length
      ? g.opleiders
      : { intro: g?.intro, tiers: g?.tiers, comparison: g?.comparison, bottomCta: g?.bottomCta }
    return {
      billing,
      opleiders: mapPricingAudience(legacyOpleiders, PRICING_FALLBACK),
      brands: mapPricingAudience(g?.brands, BRAND_PRICING_FALLBACK),
    }
  } catch {
    return PRICING_CATALOG_FALLBACK
  }
}

/** Backward-compatible trainer pricing accessor. */
export async function getPricing(): Promise<PricingData> {
  return (await getPricingCatalog()).opleiders
}

export type PublicReview = {
  id: string
  reviewerName: string
  rating: number
  body: string
  createdAt: string
}

export const getApprovedCourseReviews = (courseId: string | number) => approvedReviews({ course: { equals: courseId } })
/** Lonne 14/12 #2: reviews of a merk and its producten. */
export const getApprovedBrandReviews = (brandId: string | number) => approvedReviews({ brand: { equals: brandId } })

async function approvedReviews(subject: Record<string, unknown>): Promise<PublicReview[]> {
  try {
    const payload = await client()
    const result = await payload.find({
      collection: 'reviews' as never,
      where: { and: [subject, { status: { equals: 'approved' } }] } as never,
      sort: '-createdAt',
      limit: 50,
      depth: 0,
      overrideAccess: true,
    })
    return result.docs.map((review: any) => ({
      id: String(review.id),
      reviewerName: review.reviewerName,
      rating: Number(review.rating),
      body: review.body,
      createdAt: review.createdAt,
    }))
  } catch {
    return []
  }
}

export type CourseTierContext = {
  role: 'trainer' | 'brand'
  tier: string
  features: TierFeatures
  accentColor: string | null
}

/**
 * The collaboration line on a course page (client round 2, section 5): an
 * opleider course "In samenwerking met" a merk, or a merk course "Opleiding
 * verzorgd door" an opleider. Only shown while the collaboration counts.
 */
export async function getCourseCollaboration(course: Course): Promise<{ label: string; name: string; href: string } | null> {
  try {
    const payload = await client()
    const relId = (v: unknown) => (v && typeof v === 'object' ? Number((v as { id: unknown }).id) : v != null ? Number(v) : null)
    const c = course as Course & { collaborationBrand?: unknown; deliveredByTrainer?: unknown }
    if (c.trainer && c.collaborationBrand) {
      const brandId = relId(c.collaborationBrand)
      const trainerId = relId(c.trainer)
      if (!brandId || !trainerId || !(await hasVisibleCollaboration(payload, brandId, trainerId))) return null
      const b = await payload.findByID({ collection: 'brands', id: brandId, depth: 0 }).catch(() => null)
      return b ? { label: 'In samenwerking met', name: b.name, href: `/merken-leveranciers/${b.slug}` } : null
    }
    if (c.brand && c.deliveredByTrainer) {
      const brandId = relId(c.brand)
      const trainerId = relId(c.deliveredByTrainer)
      if (!brandId || !trainerId || !(await hasVisibleCollaboration(payload, brandId, trainerId))) return null
      const t = await payload.findByID({ collection: 'trainers', id: trainerId, depth: 0 }).catch(() => null)
      return t ? { label: 'Opleiding verzorgd door', name: t.displayName, href: `/salons-professionals/${t.slug}` } : null
    }
    return null
  } catch {
    return null
  }
}

export async function getCourseTierContext(course: Course): Promise<CourseTierContext> {
  const role = course.brand ? 'brand' : 'trainer'
  const fallback = tierForUser({ role })
  try {
    const payload = await client()
    const relation = role === 'brand' ? course.brand : course.trainer
    const profileId = relation && typeof relation === 'object' ? relation.id : relation
    if (!profileId) return { ...fallback, accentColor: null }
    const profile = await payload.findByID({
      collection: role === 'brand' ? 'brands' : 'trainers',
      id: profileId as never,
      depth: 0,
      overrideAccess: true,
    })
    const owner = (profile as { owner?: unknown }).owner
    const ownerId = owner && typeof owner === 'object' ? (owner as { id?: number | string }).id : owner
    if (!ownerId) return { ...fallback, accentColor: null }
    const user = await payload.findByID({ collection: 'users', id: ownerId as never, depth: 0, overrideAccess: true })
    const resolved = tierForUser(user)
    // Both ladders now store their own colour; brands previously got a
    // hardcoded gold that came from no field and no client request.
    const rawAccent = (profile as { profileAccentColor?: string | null }).profileAccentColor
    const accentColor =
      resolved.features.hasProfileBranding && rawAccent && /^#[0-9a-f]{6}$/i.test(rawAccent) ? rawAccent : null
    return { ...resolved, accentColor }
  } catch {
    return { ...fallback, accentColor: null }
  }
}

/**
 * Filter config for /opleiders, built in the same shape the MerkenFilterBar
 * uses (client #3: same filter style as merken). "Specialisatie" is the course
 * category taxonomy (main categories) as a multi-select mega menu; "Locatie" is
 * a single-select dropdown of the merged Belgian city list. Facets carry the
 * per-option counts shown in the bar.
 */
export async function getTrainerFilterOptions(land?: string): Promise<{ groups: MerkenGroup[]; facets: MerkenFacets }> {
  try {
    const payload = await client()
    const [res, index] = await Promise.all([
      payload.find({ collection: 'trainers', limit: 300, depth: 0 }),
      getTrainerCategoryIndex(),
    ])
    const cityCounts: Record<string, number> = {}
    const landCounts: Record<string, number> = {}
    const liveCities: { be: string[]; nl: string[] } = { be: [], nl: [] }
    res.docs.forEach((t) => {
      const country = (t.location as { country?: string } | undefined)?.country === 'nl' ? 'nl' : 'be'
      landCounts[country] = (landCounts[country] || 0) + 1
      const city = t.location?.city
      if (city) {
        cityCounts[city] = (cityCounts[city] || 0) + 1
        liveCities[country].push(city)
      }
    })
    // Client round 3 #4: Locatie follows the chosen Land; without a Land both
    // countries are listed under a België / Nederland heading.
    // Lonne 14/12 #1: only places that actually have a profile (no curated city list).
    const onlyLive = (list: string[]) =>
      Array.from(new Set(list.map((c) => c.trim()).filter((c) => c && c.toLowerCase() !== 'online'))).sort((a, b) => a.localeCompare(b, 'nl-BE'))
    const byCountry = { be: onlyLive(liveCities.be), nl: onlyLive(liveCities.nl) }
    const cityOptions =
      land === 'be' || land === 'nl'
        ? byCountry[land].map((c) => ({ value: c, label: c }))
        : [
            ...byCountry.be.map((c) => ({ value: c, label: c, group: 'België' })),
            ...byCountry.nl.map((c) => ({ value: c, label: c, group: 'Nederland' })),
          ]
    const groups: MerkenGroup[] = [
      {
        key: 'specialisatie',
        name: 'Specialisatie',
        ui: 'mega',
        multi: true,
        // Full category taxonomy (mains + subs), so Specialisatie corresponds
        // with the complete list used for courses (client #3). The picker's
        // search + A-Z index keep it usable at this size.
        options: index.allCategories,
      },
      {
        key: 'land',
        name: 'Land',
        ui: 'dropdown',
        multi: false,
        options: [
          { value: 'be', label: 'België' },
          { value: 'nl', label: 'Nederland' },
        ],
        clears: ['locatie'],
      },
      {
        key: 'locatie',
        name: 'Locatie',
        ui: 'dropdown',
        multi: false,
        options: cityOptions,
      },
    ]
    return { groups, facets: { specialisatie: index.counts, locatie: cityCounts, land: landCounts } }
  } catch {
    return {
      groups: [
        { key: 'specialisatie', name: 'Specialisatie', ui: 'mega', multi: true, options: [] },
        { key: 'locatie', name: 'Locatie', ui: 'dropdown', multi: false, options: mergeLocations().map((c) => ({ value: c, label: c })) },
      ],
      facets: {},
    }
  }
}

const BRAND_TAG_LABELS: Record<string, string> = {
  belgisch: 'Belgisch',
  vegan: 'Vegan',
  natuurlijk: 'Natuurlijk',
  professioneel: 'Professioneel',
  biologisch: 'Biologisch',
  duurzaam: 'Duurzaam',
  luxe: 'Luxe',
}

/** Distinct tags present across brands, for the /merken filters. */
export async function getBrandFilterOptions(): Promise<{ value: string; label: string }[]> {
  try {
    const payload = await client()
    const res = await payload.find({ collection: 'brands', limit: 200, depth: 0 })
    const tags = new Set<string>()
    res.docs.forEach((b) => (b.tags || []).forEach((t) => t && tags.add(t)))
    const present = Array.from(tags)
    const source = present.length ? present : Object.keys(BRAND_TAG_LABELS)
    return source.map((v) => ({ value: v, label: BRAND_TAG_LABELS[v] || v }))
  } catch {
    return Object.entries(BRAND_TAG_LABELS).map(([value, label]) => ({ value, label }))
  }
}

export const categoryTiles = CATEGORY_TILES
