import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

/** POST /api/password/reset {token, password} - sets the new password from a reset link. */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { token?: unknown; password?: unknown }
    const token = typeof body.token === 'string' ? body.token.trim() : ''
    const password = typeof body.password === 'string' ? body.password : ''
    if (!token) return NextResponse.json({ error: 'Deze link is ongeldig. Vraag een nieuwe aan.' }, { status: 400 })
    if (password.length < 8) return NextResponse.json({ error: 'Kies een wachtwoord van minstens 8 tekens.' }, { status: 400 })
    const payload = await getPayload({ config: await config })
    await payload.resetPassword({ collection: 'users', data: { token, password }, overrideAccess: true })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Deze link is verlopen of al gebruikt. Vraag een nieuwe aan.' }, { status: 400 })
  }
}
