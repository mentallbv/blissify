import React from 'react'
import type { PublicReview } from '@/lib/data'
import { ReviewForm } from './ReviewForm'

/** Lonne 14/12 #2: reviews of a merk and its producten, same look and verification as on a course page. */
export function BrandReviews({ brandId, brandName, reviews }: { brandId: string; brandName: string; reviews: PublicReview[] }) {
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0
  const stars = (n: number) => `${'★'.repeat(n)}${'☆'.repeat(5 - n)}`
  return (
    <section id="reviews" style={{ borderTop: '0.5px solid var(--border-hairline)', marginTop: 56, paddingTop: 40 }}>
      <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-regular)', fontSize: 26, color: 'var(--text-brand)', margin: '0 0 20px' }}>Reviews van {brandName}</h2>
      {reviews.length ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: 28, color: 'var(--text-brand)' }}>{avg.toFixed(1).replace('.', ',')}</strong>
            <span style={{ color: 'var(--blissify-terracotta)' }} aria-label={`${avg.toFixed(1)} van 5 sterren`}>{stars(Math.round(avg))}</span>
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: 13, color: 'var(--text-meta)' }}>{reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</span>
          </div>
          <div style={{ display: 'grid', gap: 12, marginBottom: 32, maxWidth: 760 }}>
            {reviews.map((r) => (
              <article key={r.id} style={{ border: '0.5px solid var(--border-hairline)', borderRadius: 'var(--radius-md)', background: 'var(--surface-card)', padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
                  <strong style={{ fontFamily: 'var(--font-ui)', fontSize: 14, color: 'var(--text-strong)' }}>{r.reviewerName}</strong>
                  <span style={{ color: 'var(--blissify-terracotta)', fontSize: 14 }} aria-label={`${r.rating} van 5 sterren`}>{stars(r.rating)}</span>
                </div>
                <p style={{ fontFamily: 'var(--font-ui)', fontSize: 14, lineHeight: 1.7, color: 'var(--text-body)', margin: 0 }}>{r.body}</p>
              </article>
            ))}
          </div>
        </>
      ) : (
        <p style={{ fontFamily: 'var(--font-ui)', fontSize: 14, lineHeight: 1.7, color: 'var(--text-body)', margin: '0 0 8px' }}>Er zijn nog geen goedgekeurde reviews voor dit merk.</p>
      )}
      <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-regular)', fontSize: 22, color: 'var(--text-brand)', margin: '28px 0 16px' }}>Deel jouw ervaring met {brandName}</h3>
      <ReviewForm brandId={brandId} />
    </section>
  )
}
