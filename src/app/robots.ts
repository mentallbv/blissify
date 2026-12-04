import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/email'

export default function robots(): MetadataRoute.Robots {
  const base = SITE_URL.replace(/\/$/, '')
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/dashboard', '/onboarding', '/betaling-succes', '/favorieten', '/wachtwoord-herstellen', '/admin-media-populatie'] },
    sitemap: `${base}/sitemap.xml`,
  }
}
