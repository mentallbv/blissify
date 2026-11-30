import React from 'react'
import type { Metadata } from 'next'
import Script from 'next/script'
import '../../styles/blissify.css'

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
      </body>
    </html>
  )
}
