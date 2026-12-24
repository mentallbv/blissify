'use client'

import React from 'react'
import { usePathname } from 'next/navigation'
import { Button, Input } from '@/components/ui'
import { CHOSEN_EVENT, CONSENT_KEY } from '@/lib/consent'
import { TOPICS, type Topic } from '@/lib/email-content'
import { ModalShell } from './ModalShell'

const KEY = 'bl-newsletter-popup'
const DUE = 'bl-newsletter-due'
const DELAY = 25_000
const SNOOZE = 30 * 86_400_000
/** Pages where someone is busy with something else. */
const SKIP = /^\/(inloggen|registreren|onboarding|dashboard|wachtwoord|betaling|review|klachten|contact)/

/**
 * Newsletter popup: once per 30 days, 25 seconds after the cookie choice, never
 * over another dialog and not for logged-in users. Mounted once in the layout;
 * the due time lives in sessionStorage so clicking around does not restart it.
 */
export function NewsletterPopup() {
  const path = usePathname()
  const [open, setOpen] = React.useState(false)
  const [topics, setTopics] = React.useState<Topic[]>([])
  const [email, setEmail] = React.useState('')
  const [privacy, setPrivacy] = React.useState(false)
  const [status, setStatus] = React.useState<'idle' | 'loading' | 'done'>('idle')
  const [message, setMessage] = React.useState('')
  const skip = SKIP.test(path)

  React.useEffect(() => {
    if (skip) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const show = () => {
      if (document.querySelector('[data-logged-in]')) return
      if (document.querySelector('[aria-modal="true"]') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) timer = setTimeout(show, 10_000)
      else setOpen(true)
    }
    const start = () => {
      clearTimeout(timer)
      const due = Number(sessionStorage.getItem(DUE)) || Date.now() + DELAY
      sessionStorage.setItem(DUE, String(due))
      timer = setTimeout(show, Math.max(due - Date.now(), 2_000))
    }
    try {
      const hiddenUntil = Number(localStorage.getItem(KEY) || 0)
      if (hiddenUntil > Date.now()) return
      if (localStorage.getItem(CONSENT_KEY)) start()
    } catch {
      return // no storage: we could not remember a "no", so don't ask
    }
    window.addEventListener(CHOSEN_EVENT, start)
    return () => {
      clearTimeout(timer)
      window.removeEventListener(CHOSEN_EVENT, start)
    }
  }, [skip])

  const hideFor = (ms: number) => {
    try { localStorage.setItem(KEY, String(Date.now() + ms)) } catch {}
  }
  const done = status === 'done'
  const close = React.useCallback(() => {
    if (!done) hideFor(SNOOZE)
    setOpen(false)
  }, [done])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!topics.length) return setMessage('Kies minstens één onderwerp.')
    setStatus('loading')
    setMessage('')
    try {
      const res = await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, topics, privacy }) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Inschrijven mislukt. Probeer het later opnieuw.')
      hideFor(10 * 365 * 86_400_000)
      setMessage(data?.message || 'Bedankt voor je inschrijving.')
      setStatus('done')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Er ging iets mis.')
      setStatus('idle')
    }
  }

  if (!open || skip) return null
  return (
    <ModalShell title={done ? 'Je inschrijving' : 'Waar wil je over geïnformeerd worden?'} subtitle={done ? undefined : 'Elke week het nieuwste aanbod in je mailbox.'} onClose={close} width={460}>
      {done ? (
        <div style={{ display: 'grid', gap: 18 }}>
          <p role="status" style={{ fontFamily: 'var(--font-ui)', fontSize: 15, lineHeight: 1.7, color: 'var(--text-body)', margin: 0 }}>{message}</p>
          <Button variant="primary" onClick={close}>Sluiten</Button>
        </div>
      ) : (
        <form onSubmit={submit} style={{ display: 'grid', gap: 16 }}>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 8 }}>
            <legend className="bl-visually-hidden" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>Onderwerpen</legend>
            {TOPICS.map((t) => (
              <label key={t} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', cursor: 'pointer', background: 'var(--surface-card)', border: `1px solid ${topics.includes(t) ? 'var(--text-brand)' : 'var(--border-hairline)'}`, borderRadius: 'var(--radius-md)', fontFamily: 'var(--font-ui)', fontSize: 15, color: 'var(--text-strong)' }}>
                <input type="checkbox" checked={topics.includes(t)} onChange={() => setTopics((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))} style={{ accentColor: 'var(--blissify-forest)' }} />
                {t}
              </label>
            ))}
          </fieldset>
          <Input label="E-mailadres" type="email" placeholder="jouw@email.be" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontFamily: 'var(--font-ui)', fontSize: 13, lineHeight: 1.5, color: 'var(--text-body)', cursor: 'pointer' }}>
            <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} required style={{ marginTop: 3, accentColor: 'var(--blissify-forest)', flex: 'none' }} />
            <span>Ik wil de nieuwsbrief ontvangen en ga akkoord met de verwerking van mijn gegevens volgens de <a href="/privacybeleid" target="_blank" rel="noopener noreferrer" className="bl-textlink">privacyverklaring</a>. Uitschrijven kan altijd.</span>
          </label>
          {message ? <div role="alert" style={{ fontFamily: 'var(--font-ui)', fontSize: 13, color: 'var(--status-error)', background: 'var(--status-error-bg)', borderRadius: 'var(--radius-sm)', padding: '10px 14px' }}>{message}</div> : null}
          <Button variant="primary" type="submit" fullWidth disabled={status === 'loading'}>{status === 'loading' ? 'Bezig…' : 'Inschrijven'}</Button>
        </form>
      )}
    </ModalShell>
  )
}
