import { NextResponse } from 'next/server'
import { TOPICS } from '@/lib/email-content'
import { mailchimpConfigured, newsletterSignup, type Audience } from '@/lib/mailchimp'

/** POST /api/newsletter - subscribe an email to the Mailchimp audience. */
export async function POST(req: Request) {
  try {
    const body = await req.json()
    const email = String(body.email || '').trim()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return NextResponse.json({ error: 'Vul een geldig e-mailadres in.' }, { status: 400 })
    }
    const audience: Audience | undefined = body.audience === 'professional' || body.audience === 'consumer' ? body.audience : undefined

    // The popup sends topics and asks for the privacy checkbox; the footer sends neither.
    const topics = Array.isArray(body.topics) ? TOPICS.filter((t) => body.topics.includes(t)) : undefined
    if (topics && !topics.length) return NextResponse.json({ error: 'Kies minstens één onderwerp.' }, { status: 400 })
    if (topics && body.privacy !== true) return NextResponse.json({ error: 'Ga akkoord met de privacyverklaring om je in te schrijven.' }, { status: 400 })

    const result = await newsletterSignup(email, audience, topics)
    if (result.alreadySubscribed) {
      return NextResponse.json({ success: true, message: topics ? 'Je was al ingeschreven. We hebben je onderwerpen toegevoegd.' : 'Je bent al ingeschreven voor de Blissify nieuwsbrief.' })
    }
    if (result.ok) {
      // Double opt-in: Mailchimp sends the confirmation mail (only once it is configured).
      const message = mailchimpConfigured()
        ? 'Bedankt! Bevestig je inschrijving via de e-mail die we je net stuurden.'
        : 'Bedankt! Je bent ingeschreven voor de Blissify nieuwsbrief.'
      return NextResponse.json({ success: true, message })
    }
    return NextResponse.json({ error: 'Inschrijven mislukt. Probeer het later opnieuw.' }, { status: 502 })
  } catch {
    return NextResponse.json({ error: 'Er ging iets mis.' }, { status: 500 })
  }
}
