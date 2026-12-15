import React from 'react'
import { SocialProof } from '@/components/site/SocialProof'
import { getSocialProof } from '@/lib/social-proof'
import { SaveCourseButton } from '@/components/site/SaveCourseButton'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SiteChrome } from '@/components/site/SiteChrome'
import { ButtonLink, TypeBadge } from '@/components/ui'
import { BrandTabs } from '@/components/site/BrandTabs'
import { getBrandBySlug, getApprovedBrandReviews } from '@/lib/data'
import { TrackPageView } from '@/components/site/TrackPageView'
import { TrackedLink } from '@/components/site/TrackedLink'
import { BrandReviews } from '@/components/site/BrandReviews'
import { VacancyCard } from '@/components/site/VacancyCard'
import { getVacanciesForProfile } from '@/lib/vacancies'
import { WorkspaceCard } from '@/components/site/WorkspaceCard'
import { getWorkspacesForProfile } from '@/lib/workspaces'
import { RichTextContent } from '@/components/site/RichTextContent'
import { cssUrl } from '@/lib/css-url'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const { brand } = await getBrandBySlug(slug)
  if (!brand) return {}
  return {
    title: `${brand.name} - Opleidingen en opleiders`,
    description: `Ontdek ${brand.name}: ${brand.courseCount} ${brand.courseCount === 1 ? 'opleiding' : 'opleidingen'} en samenwerkende opleiders in België en Nederland. Vergelijk het aanbod op Blissify.`,
  }
}

export default async function MerkPage({ params }: Params) {
  const { slug } = await params
  const { brand, providers, collaboratingProviders, courses } = await getBrandBySlug(slug)
  if (!brand) notFound()
  const socialProof = brand.id != null ? await getSocialProof('brand', Number(brand.id)) : null
  const vacancies = brand.id != null ? await getVacanciesForProfile('brand', Number(brand.id)) : []
  const workspaces = brand.id != null ? await getWorkspacesForProfile('brand', Number(brand.id)) : []
  const reviews = brand.id != null ? await getApprovedBrandReviews(brand.id) : []
  const partnerType = ({
    productmerken: 'Productmerk',
    apparatuurmerken: 'Apparatuurmerk',
    groothandels_distributeurs: 'Groothandel / Distributeur',
    leveranciers: 'Leverancier',
  } as Record<string, string>)[brand.partnerType || ''] || 'Merk & Leverancier'
  const origin = ({
    belgisch: 'Belgisch',
    nederlands: 'Nederlands',
    europees: 'Europees',
    internationaal: 'Internationaal',
  } as Record<string, string>)[brand.origin || ''] || 'Herkomst niet vermeld'

  return (
    <SiteChrome>
      {brand.id != null ? <TrackPageView kind="brand" id={brand.id} /> : null}
      <div>
      {/* Dark forest header (brand cover as backdrop when present) */}
      <header
        style={{
          background: 'var(--surface-deep)',
          backgroundImage: brand.cover ? `linear-gradient(rgba(63, 75, 90, 0.78),rgba(95, 88, 102, 0.7)), ${cssUrl(brand.cover)}` : undefined,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="bl-container" style={{ paddingTop: 48, paddingBottom: 48 }}>
          <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
            <div style={{ width: 80, height: 80, borderRadius: 'var(--radius-md)', background: 'var(--surface-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '0 0 80px', overflow: 'hidden' }}>
              {brand.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={brand.logo} alt={brand.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-light)', fontSize: 40, color: 'var(--blissify-forest)' }}>
                  {brand.initial}
                </span>
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-light)', fontSize: 48, lineHeight: 1.1, letterSpacing: '-0.01em', color: 'var(--blissify-chalk)', margin: 0 }}>
                {brand.name}
              </h1>
              <p style={{ fontFamily: 'var(--font-ui)', fontSize: 14, color: 'rgba(225, 230, 234,0.7)', margin: '8px 0 12px' }}>
                {partnerType} · {origin}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <TypeBadge type="brand" style={{ background: 'rgba(255, 255, 255, 0.16)', color: '#fff' }} />
                <SocialProof count={socialProof} />
                {brand.hasPremiumBadge ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 'var(--radius-pill)', padding: '5px 11px', background: 'var(--blissify-chalk)', color: 'var(--text-brand)', fontFamily: 'var(--font-ui)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.09em' }}>
                    <i className="ti ti-crown" /> Premium
                  </span>
                ) : null}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              {brand.email ? (
                <ButtonLink href={`mailto:${brand.email}?subject=${encodeURIComponent(`Informatieaanvraag via Blissify over ${brand.name}`)}`} variant="light" size="sm" icon={<i className="ti ti-mail" />}>
                  Vraag meer informatie
                </ButtonLink>
              ) : null}
              <SaveCourseButton tone="light" course={{ kind: 'merk', href: `/merken-leveranciers/${slug}`, title: brand.name, category: partnerType, provider: origin, location: origin, price: '', format: '', image: brand.cover || brand.logo || null, providerType: 'brand' }} />
              {brand.website ? <TrackedLink kind="brand" entityId={brand.id} type="website_click" href={brand.website} target="_blank" rel="noopener noreferrer" aria-label="Website" style={{ color: 'var(--blissify-chalk)', fontSize: 20 }}><i className="ti ti-world" /></TrackedLink> : null}
              {brand.social?.instagram ? <TrackedLink kind="brand" entityId={brand.id} type="social_click" href={brand.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" style={{ color: 'var(--blissify-chalk)', fontSize: 20 }}><i className="ti ti-brand-instagram" /></TrackedLink> : null}
              {brand.social?.facebook ? <TrackedLink kind="brand" entityId={brand.id} type="social_click" href={brand.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" style={{ color: 'var(--blissify-chalk)', fontSize: 20 }}><i className="ti ti-brand-facebook" /></TrackedLink> : null}
              {brand.social?.tiktok ? <TrackedLink kind="brand" entityId={brand.id} type="social_click" href={brand.social.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok" style={{ color: 'var(--blissify-chalk)', fontSize: 20 }}><i className="ti ti-brand-tiktok" /></TrackedLink> : null}
            </div>
          </div>
        </div>
      </header>

      <section className="bl-container" style={{ paddingTop: 48, paddingBottom: 96 }}>
        {brand.description ? (
          <div style={{ marginBottom: 56 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-regular)', fontSize: 26, color: 'var(--text-brand)', margin: '0 0 20px' }}>Over {brand.name}</h2>
            <RichTextContent data={brand.description} />
          </div>
        ) : null}

        {brand.gallery?.length ? (
          <div style={{ marginBottom: 56 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-regular)', fontSize: 26, color: 'var(--text-brand)', margin: '0 0 20px' }}>Sfeer &amp; producten</h2>
            <div className="bl-brand-gallery" style={{ display: 'grid', gridTemplateColumns: brand.gallery.length === 1 ? '1fr' : 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
              {brand.gallery.map((item, index) => (
                <figure key={`${item.image}-${index}`} style={{ margin: 0, height: 300, borderRadius: 'var(--radius-md)', overflow: 'hidden', position: 'relative', background: 'var(--surface-soft)' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.image} alt={item.caption || `${brand.name} sfeerfoto ${index + 1}`} style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, objectFit: 'cover' }} />
                  {item.caption ? <figcaption style={{ position: 'absolute', left: 14, bottom: 12, right: 14, color: '#fff', fontFamily: 'var(--font-ui)', fontSize: 12, textShadow: '0 1px 8px rgba(0,0,0,.65)' }}>{item.caption}</figcaption> : null}
                </figure>
              ))}
            </div>
          </div>
        ) : null}
        <BrandTabs brand={brand} providers={providers} courses={courses} />

        {collaboratingProviders.length ? (
          <section style={{ borderTop: '0.5px solid var(--border-hairline)', marginTop: 56, paddingTop: 40 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-regular)', fontSize: 26, color: 'var(--text-brand)', margin: '0 0 6px' }}>Samenwerkende opleiders</h2>
            <p style={{ fontFamily: 'var(--font-ui)', fontSize: 14, color: 'var(--text-body)', margin: '0 0 20px', maxWidth: 620 }}>
              Opleiders die samenwerken met {brand.name}.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {collaboratingProviders.map((op) => (
                <a key={op.slug} href={`/salons-professionals/${op.slug}`} className="bl-textlink" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, border: '0.5px solid var(--border-hairline)', borderRadius: 'var(--radius-pill)', padding: '8px 16px', fontFamily: 'var(--font-ui)', fontSize: 14, color: 'var(--text-accent)' }}>
                  <i className="ti ti-user" style={{ fontSize: 15 }} />
                  {op.name}
                </a>
              ))}
            </div>
          </section>
        ) : null}

        {brand.localPartners?.length ? (
          <section style={{ borderTop: '0.5px solid var(--border-hairline)', marginTop: 56, paddingTop: 40 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-regular)', fontSize: 26, color: 'var(--text-brand)', margin: '0 0 20px' }}>Lokale partners &amp; distributeurs</h2>
            <div className="bl-grid-3">
              {brand.localPartners.map((partner, index) => (
                <div key={`${partner.name}-${index}`} style={{ border: '0.5px solid var(--border-hairline)', borderRadius: 'var(--radius-md)', background: 'var(--surface-card)', padding: 20 }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, color: 'var(--text-brand)' }}>{partner.name}</div>
                  <div style={{ fontFamily: 'var(--font-ui)', fontSize: 12, color: 'var(--text-meta)', marginTop: 5 }}>{partner.country}</div>
                  {partner.website ? <a href={partner.website} target="_blank" rel="noopener noreferrer" className="bl-textlink" style={{ display: 'inline-block', marginTop: 12 }}>Website bezoeken</a> : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {brand.id != null ? <BrandReviews brandId={String(brand.id)} brandName={brand.name} reviews={reviews} /> : null}
      </section>
      {vacancies.length ? (
        <section className="bl-container" style={{ paddingTop: 0, paddingBottom: 96 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-regular)', fontSize: 28, color: 'var(--text-brand)', margin: '0 0 24px' }}>Vacatures bij {brand.name}</h2>
          <div className="bl-list">
            {vacancies.map((v) => <VacancyCard key={v.id} v={v} />)}
          </div>
        </section>
      ) : null}
      {workspaces.length ? (
        <section className="bl-container" style={{ paddingTop: 0, paddingBottom: 96 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-regular)', fontSize: 28, color: 'var(--text-brand)', margin: '0 0 24px' }}>Werkruimtes bij {brand.name}</h2>
          <div className="bl-grid-3">
            {workspaces.map((w) => <WorkspaceCard key={w.id} w={w} />)}
          </div>
        </section>
      ) : null}
      </div>
    </SiteChrome>
  )
}
