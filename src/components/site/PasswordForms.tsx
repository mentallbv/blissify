'use client'

import React from 'react'
import { Input, Button } from '@/components/ui'

const errorBox: React.CSSProperties = { fontFamily: 'var(--font-ui)', fontSize: 13, color: 'var(--status-error)', background: 'var(--status-error-bg)', borderRadius: 'var(--radius-sm)', padding: '10px 14px' }
const doneBox: React.CSSProperties = { fontFamily: 'var(--font-ui)', fontSize: 14, lineHeight: 1.6, color: 'var(--text-body)', background: 'var(--surface-soft)', borderRadius: 'var(--radius-sm)', padding: '14px 16px' }

/** Step 1: ask for the email address and send the reset link. */
export function ForgotPasswordForm({ initialEmail = '' }: { initialEmail?: string }) {
  const [email, setEmail] = React.useState(initialEmail)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [sent, setSent] = React.useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const res = await fetch('/api/password/forgot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }).catch(() => null)
    const data = await res?.json().catch(() => ({}))
    setLoading(false)
    if (!res?.ok) return setError(data?.error || 'Er ging iets mis. Probeer het opnieuw.')
    setSent(true)
  }

  if (sent) {
    return (
      <div role="status" style={doneBox}>
        Als er een account bestaat voor <strong>{email}</strong>, ontvang je binnen enkele minuten een e-mail met een link om een nieuw wachtwoord te kiezen. Kijk ook even in je spam. De link is 1 uur geldig.
      </div>
    )
  }
  return (
    <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Input label="E-mailadres" type="email" placeholder="jouw@email.be" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
      {error ? <div role="alert" style={errorBox}>{error}</div> : null}
      <Button variant="primary" fullWidth type="submit" disabled={loading}>
        {loading ? 'Versturen…' : 'Stuur me een link'}
      </Button>
    </form>
  )
}

/** Step 2: choose a new password from the link in the email. */
export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = React.useState('')
  const [repeat, setRepeat] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  if (!token) {
    return (
      <div style={doneBox}>
        Deze link is onvolledig. <a href="/wachtwoord-vergeten" className="bl-textlink">Vraag een nieuwe link aan</a>.
      </div>
    )
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8) return setError('Kies een wachtwoord van minstens 8 tekens.')
    if (password !== repeat) return setError('De twee wachtwoorden zijn niet hetzelfde.')
    setLoading(true)
    const res = await fetch('/api/password/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, password }) }).catch(() => null)
    const data = await res?.json().catch(() => ({}))
    if (!res?.ok) {
      setLoading(false)
      return setError(data?.error || 'Er ging iets mis. Probeer het opnieuw.')
    }
    window.location.href = '/inloggen?herstel=ok'
  }

  return (
    <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Input label="Nieuw wachtwoord" type="password" autoComplete="new-password" placeholder="Minstens 8 tekens" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
      <Input label="Herhaal wachtwoord" type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} required />
      {error ? (
        <div role="alert" style={errorBox}>
          {error}
          {/verlopen|ongeldig/.test(error) ? <> <a href="/wachtwoord-vergeten" className="bl-textlink">Nieuwe link aanvragen</a></> : null}
        </div>
      ) : null}
      <Button variant="primary" fullWidth type="submit" disabled={loading}>
        {loading ? 'Opslaan…' : 'Wachtwoord opslaan'}
      </Button>
    </form>
  )
}
