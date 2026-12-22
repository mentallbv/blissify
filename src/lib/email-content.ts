import { button, cards, emailLayout, esc, heading, paragraph, quote, stats, steps, type EmailCard } from './email-layout'

/** Dutch texts of the automated e-mails (Mailchimp briefing, 22 Dec 2026). No server imports, so scripts can render them. */

export type Mail = { subject: string; html: string }

export function welcomeMail(siteUrl: string, name: string, role: 'trainer' | 'brand'): Mail {
  return {
    subject: 'Welkom bij Blissify',
    html: emailLayout({
      siteUrl,
      title: 'Welkom bij Blissify',
      preheader: 'Je account is klaar. Zo ga je van start.',
      content:
        paragraph(`Dag ${name},`) +
        paragraph('Je account is aangemaakt. In drie stappen ben je zichtbaar voor professionals en klanten in België en Nederland.') +
        steps([
          { title: 'Kies je abonnement', text: 'Selecteer de formule die bij je onderneming past.' },
          { title: 'Vul je profiel aan', text: 'Voeg je logo, foto’s en een korte voorstelling toe.' },
          role === 'brand'
            ? { title: 'Stel je merk voor', text: 'Toon je producten en, afhankelijk van je abonnement, ook je opleidingen, vacatures en werkruimtes.' }
            : { title: 'Plaats je aanbod', text: 'Publiceer je opleidingen, vacatures of werkruimtes.' },
        ]) +
        button('Naar mijn dashboard', `${siteUrl}/dashboard`) +
        paragraph('Vragen? We helpen je graag via het contactformulier op de website.'),
    }),
  }
}

const mailchimpFooter = `Je ontvangt deze e-mail omdat je je hiervoor hebt ingeschreven.<br>*|LIST:ADDRESS|*<br><a href="*|UPDATE_PROFILE|*" style="color:#3F4B5A">Voorkeuren aanpassen</a> &nbsp;·&nbsp; <a href="*|UNSUB|*" style="color:#3F4B5A">Uitschrijven</a>`

/** Mailchimp flow, one week after registration. */
export function tipsMail(siteUrl: string): Mail {
  return {
    subject: 'Zo haal je meer uit Blissify',
    html: emailLayout({
      siteUrl,
      title: 'Zo haal je meer uit Blissify',
      preheader: 'Vier tips om sneller gevonden te worden.',
      content:
        paragraph('Dag,') +
        paragraph('Je bent nu een week aan boord. Met deze vier tips maak je het bezoekers makkelijk om je te vinden en contact op te nemen.') +
        steps([
          { title: 'Maak je profiel volledig', text: 'Een duidelijke beschrijving, je locatie en goede foto’s geven bezoekers vertrouwen.' },
          { title: 'Kies de juiste categorieën', text: 'Zo verschijn je bij de filters die bezoekers gebruiken.' },
          { title: 'Verzamel reviews', text: 'Deel je persoonlijke reviewlink met klanten en cursisten. Je vindt hem in je dashboard.' },
          { title: 'Reageer snel op aanvragen', text: 'Nieuwe aanvragen vind je in je dashboard en in je mailbox.' },
        ]) +
        button('Mijn profiel aanvullen', `${siteUrl}/dashboard/profiel`),
      footer: mailchimpFooter,
    }),
  }
}

/** Mailchimp flow, one month after registration. SURVEY_URL is replaced by the Mailchimp survey link. */
export function opinionMail(siteUrl: string, surveyUrl = 'https://SURVEY_URL'): Mail {
  return {
    subject: 'Jouw mening telt',
    html: emailLayout({
      siteUrl,
      title: 'Jouw mening telt',
      preheader: 'Vertel ons wat goed gaat en wat beter kan.',
      content:
        paragraph('Dag,') +
        paragraph('Je gebruikt Blissify nu een maand. We horen graag hoe je dat ervaart: wat werkt goed, wat mis je en wat kan beter?') +
        paragraph('De vragenlijst is kort. Met je antwoorden bepalen we wat we als eerste verbeteren.') +
        button('Geef je mening', surveyUrl) +
        paragraph('Bedankt voor je hulp.') +
        paragraph('Team Blissify'),
      footer: mailchimpFooter,
    }),
  }
}

export const TOPICS = ['Opleidingen', 'Werkruimtes te huur', 'Vacatures'] as const
export type Topic = (typeof TOPICS)[number]
/** Mailchimp group category. No colons: they break the INTERESTED merge tag. */
export const TOPIC_GROUP = 'Interesses'

export type NewsletterData = {
  topCourses: EmailCard[]
  newCourses: EmailCard[]
  reviews: { text: string; by: string; rating: number }[]
  workspaces: EmailCard[]
  vacancies: EmailCard[]
}

/** Topics with something new this week; only people who chose one of these get the mail. */
export function topicsWithNews(d: NewsletterData): Topic[] {
  const out: Topic[] = []
  if (d.newCourses.length || d.reviews.length) out.push('Opleidingen')
  if (d.workspaces.length) out.push('Werkruimtes te huur')
  if (d.vacancies.length) out.push('Vacatures')
  return out
}

export function newsletterMail(siteUrl: string, d: NewsletterData): Mail {
  const news = topicsWithNews(d)
  const section = (topic: Topic, html: string) => (news.includes(topic) ? `*|INTERESTED:${TOPIC_GROUP}:${topic}|*${html}*|END:INTERESTED|*` : '')
  const courses =
    (d.topCourses.length ? heading('Topopleidingen') + cards(d.topCourses) : '') +
    (d.newCourses.length ? heading('Nieuwe opleidingen') + cards(d.newCourses) : '') +
    (d.reviews.length ? heading('Wat anderen zeggen') + d.reviews.map((r) => quote(r.text, r.by, r.rating)).join('') : '') +
    button('Alle opleidingen', `${siteUrl}/opleidingen`)
  return {
    subject: 'Nieuw deze week op Blissify',
    html: emailLayout({
      siteUrl,
      title: 'Nieuw deze week op Blissify',
      preheader: 'Een selectie op basis van jouw interesses.',
      content:
        paragraph('Dag,') +
        paragraph('Dit is er deze week bijgekomen binnen de onderwerpen die jij volgt.') +
        section('Opleidingen', courses) +
        section('Werkruimtes te huur', heading('Nieuwe werkruimtes te huur') + cards(d.workspaces) + button('Alle werkruimtes', `${siteUrl}/werkruimtes`)) +
        section('Vacatures', heading('Nieuwe vacatures') + cards(d.vacancies) + button('Alle vacatures', `${siteUrl}/vacatures`)),
      footer: mailchimpFooter,
    }),
  }
}

export type ReportRow = { label: string; value: number; previous: number }

export function providerReportMail(siteUrl: string, o: { name: string; period: string; rows: ReportRow[]; full: boolean; stopUrl: string }): Mail {
  const footer = `Je ontvangt dit weekrapport als aanbieder op Blissify. <a href="${esc(o.stopUrl)}" style="color:#3F4B5A">Weekrapport stopzetten</a>`
  if (!o.full) {
    return {
      subject: 'Je profiel werd deze week bekeken',
      html: emailLayout({
        siteUrl,
        title: 'Er was activiteit op je profiel',
        content:
          paragraph(`Dag ${o.name},`) +
          paragraph(`Bezoekers bekeken in de week van ${o.period} je profiel of je aanbod op Blissify.`) +
          paragraph('Met Premium of Ultimate zie je hoeveel mensen je bereikt, hoeveel er doorklikken en hoe dat evolueert.') +
          button('Bekijk de abonnementen', `${siteUrl}/dashboard/abonnement`),
        footer,
      }),
    }
  }
  return {
    subject: `Je weekrapport: ${o.period}`,
    html: emailLayout({
      siteUrl,
      title: 'Je week op Blissify',
      preheader: `Je cijfers van ${o.period}.`,
      content: paragraph(`Dag ${o.name},`) + paragraph(`Dit zijn je resultaten van ${o.period}.`) + stats(o.rows) + button('Bekijk alle statistieken', `${siteUrl}/dashboard/analytics`),
      footer,
    }),
  }
}
