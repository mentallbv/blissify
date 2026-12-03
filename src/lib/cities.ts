/** Belgian cities/regions used for category+city SEO landing pages. */
export const CITIES: Record<string, string> = {
  antwerpen: 'Antwerpen',
  gent: 'Gent',
  brussel: 'Brussel',
  brugge: 'Brugge',
  leuven: 'Leuven',
  limburg: 'Limburg',
  hasselt: 'Hasselt',
  mechelen: 'Mechelen',
  kortrijk: 'Kortrijk',
  'west-vlaanderen': 'West-Vlaanderen',
}

export const CITY_SLUGS = Object.keys(CITIES)

/**
 * Canonical location options for the search/filter dropdowns. The live list is
 * built from cities that actually have published courses, which stays sparse
 * early on; this curated set of the main Belgian cities (plus Online) keeps the
 * "Locatie" dropdown usefully full (client feedback #1: expand the locations).
 * `mergeLocations` unions it with the live cities, de-duplicates, sorts nl-BE
 * and always pins "Online" last.
 */
export const LOCATION_OPTIONS: string[] = [
  'Antwerpen',
  'Gent',
  'Brussel',
  'Brugge',
  'Leuven',
  'Mechelen',
  'Hasselt',
  'Genk',
  'Kortrijk',
  'Oostende',
  'Aalst',
  'Sint-Niklaas',
  'Roeselare',
  'Turnhout',
  'Dendermonde',
  'Lokeren',
  'Vilvoorde',
  'Online',
]

/** Main Dutch cities for the Locatie dropdowns (client round 2 #3.6 / #1.1). */
export const NL_LOCATION_OPTIONS: string[] = [
  'Amsterdam',
  'Rotterdam',
  'Den Haag',
  'Utrecht',
  'Eindhoven',
  'Tilburg',
  'Groningen',
  'Breda',
  'Nijmegen',
  "'s-Hertogenbosch",
  'Maastricht',
  'Arnhem',
  'Haarlem',
  'Zwolle',
]

export type CitiesByCountry = { be: string[]; nl: string[] }

/** Curated + live cities per country, sorted; "Online" is not part of either. */
export function mergeLocationsByCountry(live: { be?: string[]; nl?: string[] } = {}): CitiesByCountry {
  const build = (base: string[], extra: string[] = []) =>
    Array.from(new Set([...base, ...extra].map((c) => c && c.trim()).filter((c): c is string => Boolean(c) && c.toLowerCase() !== 'online'))).sort(
      (a, b) => a.localeCompare(b, 'nl-BE'),
    )
  return {
    be: build(LOCATION_OPTIONS, live.be),
    nl: build(NL_LOCATION_OPTIONS, live.nl),
  }
}

export function mergeLocations(live: string[] = []): string[] {
  const set = new Set<string>()
  for (const c of [...LOCATION_OPTIONS, ...live]) {
    if (c && c.trim()) set.add(c.trim())
  }
  const all = Array.from(set)
  const online = all.filter((c) => c.toLowerCase() === 'online')
  const rest = all
    .filter((c) => c.toLowerCase() !== 'online')
    .sort((a, b) => a.localeCompare(b, 'nl-BE'))
  return [...rest, ...online]
}

export function isCitySlug(slug: string): boolean {
  return slug.toLowerCase() in CITIES
}

export function cityName(slug: string): string | null {
  return CITIES[slug.toLowerCase()] || null
}

/** Priority category/city combos to pre-render at build (from the copy doc). */
export const PRIORITY_CITY_COMBOS: { category: string; city: string }[] = [
  { category: 'massage', city: 'antwerpen' },
  { category: 'massage', city: 'gent' },
  { category: 'massage', city: 'brussel' },
  { category: 'nagelstyliste', city: 'antwerpen' },
  { category: 'nagelstyliste', city: 'gent' },
  { category: 'nagelstyliste', city: 'limburg' },
  { category: 'voetreflexologie', city: 'antwerpen' },
  { category: 'yoga', city: 'brussel' },
]

/**
 * One spelling per city for filters and cards: "hasselt " and "Hasselt" were
 * listed as two cities (round 5). Trims and capitalises the first letter;
 * names like "'s-Hertogenbosch" are left as they are.
 */
export function cityLabel(city: string | null | undefined): string {
  const c = (city || '').trim().replace(/\s+/g, ' ')
  return /^[a-zà-ÿ]/.test(c) ? c[0].toUpperCase() + c.slice(1) : c
}

/** Payload filter matching a city whatever its stored capitalisation. */
export function cityWhere(city: string): Record<string, unknown> {
  const c = cityLabel(city)
  const variants = Array.from(new Set([c, c.toLowerCase(), c.toUpperCase(), city.trim()]))
  return { or: variants.map((v) => ({ city: { equals: v } })) }
}
