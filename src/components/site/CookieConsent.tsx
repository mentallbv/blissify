'use client'
import React from 'react'
import { Button } from '@/components/ui'
import { CHOSEN_EVENT, CONSENT_KEY, OPEN_EVENT } from '@/lib/consent'

/**
 * Cookie banner with Google Consent Mode v2. Analytics and marketing tags in
 * GTM stay off (consent "denied", set before GTM loads in the layout) until the
 * visitor chooses. The choice is kept in localStorage; "Cookie-instellingen"
 * in the footer reopens the banner.
 */

type Choice = { analytics: boolean; marketing: boolean }

function apply(choice: Choice) {
  const w = window as unknown as { dataLayer?: unknown[] }
  w.dataLayer = w.dataLayer || []
  // Same shape as gtag(): GTM reads the `arguments` object.
  function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments)
  }
  const g = (v: boolean) => (v ? 'granted' : 'denied')
  gtag('consent', 'update', {
    analytics_storage: g(choice.analytics),
    ad_storage: g(choice.marketing),
    ad_user_data: g(choice.marketing),
    ad_personalization: g(choice.marketing),
  })
  w.dataLayer.push({ event: 'consent_update', consent_analytics: choice.analytics, consent_marketing: choice.marketing })
}

export function CookieConsent() {
  const [open, setOpen] = React.useState(false)
  const [details, setDetails] = React.useState(false)
  const [choice, setChoice] = React.useState<Choice>({ analytics: false, marketing: false })

  React.useEffect(() => {
    let saved: Choice | null = null
    try { saved = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null') } catch {}
    if (saved) setChoice(saved)
    else setOpen(true)
    const reopen = () => { setDetails(true); setOpen(true) }
    window.addEventListener(OPEN_EVENT, reopen)
    return () => window.removeEventListener(OPEN_EVENT, reopen)
  }, [])

  const save = (c: Choice) => {
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ ...c, at: new Date().toISOString() })) } catch {}
    apply(c)
    window.dispatchEvent(new Event(CHOSEN_EVENT))
    setChoice(c)
    setOpen(false)
    setDetails(false)
  }

  if (!open) return null

  const row = (key: keyof Choice | 'necessary', title: string, text: string) => (
    <label key={key} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 0', borderTop: '0.5px solid var(--border-hairline)', cursor: key === 'necessary' ? 'default' : 'pointer' }}>
      <input
        type="checkbox"
        checked={key === 'necessary' ? true : choice[key]}
        disabled={key === 'necessary'}
        onChange={(e) => key !== 'necessary' && setChoice((c) => ({ ...c, [key]: e.target.checked }))}
        style={{ marginTop: 3, accentColor: 'var(--text-brand)' }}
      />
      <span>
        <strong style={{ display: 'block', fontWeight: 600, color: 'var(--text-brand)' }}>{title}</strong>
        <span>{text}</span>
      </span>
    </label>
  )

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="bl-cookie-title"
      style={{
        position: 'fixed', zIndex: 60, left: 16, right: 16, bottom: 16, marginInline: 'auto', maxWidth: 560,
        background: 'var(--surface-card)', border: '0.5px solid var(--border-hairline)', borderRadius: 'var(--radius-md)',
        boxShadow: '0 12px 40px rgba(20, 30, 40, 0.18)', padding: 24,
        fontFamily: 'var(--font-ui)', fontSize: 14, lineHeight: 1.6, color: 'var(--text-body)',
      }}
    >
      <h2 id="bl-cookie-title" style={{ margin: '0 0 8px', fontFamily: 'var(--font-display)', fontWeight: 'var(--fw-display-light)' as never, fontSize: 22, color: 'var(--text-brand)' }}>
        Cookies op Blissify
      </h2>
      <p style={{ margin: '0 0 16px' }}>
        We gebruiken noodzakelijke cookies om de site te laten werken. Met jouw toestemming meten we ook het gebruik
        (statistiek) en tonen we relevantere advertenties (marketing). Meer info in ons{' '}
        <a href="/cookiebeleid" style={{ color: 'var(--text-brand)' }}>cookiebeleid</a>.
      </p>
      {details && (
        <div style={{ marginBottom: 16 }}>
          {row('necessary', 'Noodzakelijk', 'Inloggen, formulieren en je cookiekeuze. Altijd aan.')}
          {row('analytics', 'Statistiek', 'Anoniem meten welke pagina’s bezocht worden (Google Analytics).')}
          {row('marketing', 'Marketing', 'Advertenties en het meten ervan (bv. Google Ads, Meta).')}
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' }}>
        {details ? (
          <Button variant="ghost" size="sm" onClick={() => save(choice)}>Keuze opslaan</Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setDetails(true)}>Instellingen</Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => save({ analytics: false, marketing: false })}>Enkel noodzakelijk</Button>
        <Button variant="primary" size="sm" onClick={() => save({ analytics: true, marketing: true })}>Alles accepteren</Button>
      </div>
    </div>
  )
}

export function CookieSettingsLink({ style, className }: { style?: React.CSSProperties; className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit', ...style }}
    >
      Cookie-instellingen
    </button>
  )
}
