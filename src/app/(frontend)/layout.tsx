import React from 'react'
import type { Metadata } from 'next'
import Script from 'next/script'
import '../../styles/blissify.css'
import { CookieConsent } from '@/components/site/CookieConsent'
import { NewsletterPopup } from '@/components/site/NewsletterPopup'
import { CONSENT_KEY } from '@/lib/consent'

export const metadata: Metadata = {
  title: {
    // Copy 10/2026 (homepage title, under 60 characters).
    default: 'Opleidingen, vacatures en werkruimtes beauty & wellness | Blissify',
    template: '%s | Blissify',
  },
  description:
    'Het platform voor beauty- en wellnessprofessionals in België en Nederland. Vind opleidingen, merken, werkruimtes en vacatures op één plek.',
  icons: {
    icon: [
      { url: '/brand/favicon.svg', type: 'image/svg+xml' },
      { url: '/brand/favicon-32.png', sizes: '32x32' },
      { url: '/brand/favicon-64.png', sizes: '64x64' },
    ],
    apple: '/brand/apple-touch-icon.png',
  },
}

const GTM_ID = 'GTM-NCLP83KT'

export default function FrontendLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css"
        />
        {/* Consent Mode v2 defaults: everything off until the visitor chooses
            (CookieConsent). Must run before GTM, so it is inline in <head>. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});try{var c=JSON.parse(localStorage.getItem('${CONSENT_KEY}')||'null');if(c){var g=function(v){return v?'granted':'denied'};gtag('consent','update',{analytics_storage:g(c.analytics),ad_storage:g(c.marketing),ad_user_data:g(c.marketing),ad_personalization:g(c.marketing)});}}catch(e){}`,
          }}
        />
        {/* Google Tag Manager (standard container snippet). */}
        <Script id="gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
        </Script>
      </head>
      <body>
        <noscript>
          <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: 'none', visibility: 'hidden' }} />
        </noscript>
        {children}
        <CookieConsent />
        <NewsletterPopup />
      </body>
    </html>
  )
}
