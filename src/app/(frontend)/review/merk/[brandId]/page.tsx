import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { SiteChrome } from '@/components/site/SiteChrome'
import { ReviewForm } from '@/components/site/ReviewForm'

// Lonne 14/12 #2: the review link a merk shares with its clients, for the merk and its producten.
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Schrijf een review', robots: { index: false, follow: false } }

export default async function BrandReviewLinkPage({ params }: { params: Promise<{ brandId: string }> }) {
  const { brandId } = await params
  if (!/^\d+$/.test(brandId)) notFound()
  const payload = await getPayload({ config: await config })
  const brand = await payload.findByID({ collection: 'brands', id: Number(brandId), depth: 0, overrideAccess: true }).catch(() => null)
  if (!brand) notFound()
  const name = String(brand.name || '')

  return (
    <SiteChrome>
      <section className="bl-container" style={{ paddingTop: 72, paddingBottom: 96, maxWidth: 760 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-light)', fontSize: 'clamp(30px, 4vw, 44px)', lineHeight: 1.1, letterSpacing: '-0.01em', color: 'var(--text-brand)', margin: 0, textWrap: 'balance' }}>
          Hoe ervaar je {name}?
        </h1>
        <p style={{ fontFamily: 'var(--font-ui)', fontSize: 16, lineHeight: 1.7, color: 'var(--text-body)', margin: '14px 0 32px', maxWidth: 620 }}>
          {name} vraagt je om je ervaring met het merk en de producten te delen. Je review helpt andere professionals kiezen. Na het versturen krijg je een e-mail om je review te bevestigen. Daarna controleert Blissify ze voordat ze op de merkpagina verschijnt.
        </p>
        <ReviewForm brandId={String(brand.id)} />
        {brand.slug ? (
          <p style={{ fontFamily: 'var(--font-ui)', fontSize: 14, color: 'var(--text-meta)', margin: '32px 0 0' }}>
            <a href={`/merken-leveranciers/${brand.slug}`} className="bl-textlink">Bekijk {name} op Blissify</a>
          </p>
        ) : null}
      </section>
    </SiteChrome>
  )
}
