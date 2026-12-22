import type { CollectionConfig, FieldAccess } from 'payload'
import { isAdmin, isAdminOrSelf } from '@/access'
import { tierForUser } from '@/lib/tier-features'

const adminOnlyField: FieldAccess = ({ req }) => {
  const user = req.user as any
  return user?.role === 'admin'
}

const premiumTemplateField: FieldAccess = ({ req }) => {
  const user = req.user as { role?: string; subscriptionTier?: string; brandTier?: string } | null
  return user?.role === 'admin' || Boolean(user && tierForUser(user).features.hasResponseTemplates)
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    // Persistent login for seven days. Payload stores the JWT in an HTTP-only
    // cookie with the same expiry; explicit logout invalidates it immediately.
    tokenExpiration: 60 * 60 * 24 * 7,
    cookies: {
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    },
    maxLoginAttempts: 5,
    lockTime: 600000,
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'role', 'subscriptionTier'],
    group: 'Beheer',
    // Hide the Users list from non-admins entirely
    hidden: ({ user }) => (user as any)?.role !== 'admin',
  },
  access: {
    create: isAdmin,
    read: isAdminOrSelf,
    update: isAdminOrSelf,
    delete: isAdmin,
    admin: ({ req }) => (req.user as { role?: string })?.role === 'admin',
  },
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        if (operation !== 'update') return
        const current = doc as { id: number | string; role?: string; subscriptionTier?: string; brandTier?: string }
        const previous = previousDoc as { subscriptionTier?: string; brandTier?: string } | undefined
        const tierChanged =
          current.subscriptionTier !== previous?.subscriptionTier ||
          current.brandTier !== previous?.brandTier
        if (!tierChanged || (current.role !== 'trainer' && current.role !== 'brand')) return

        const collection = current.role === 'brand' ? 'brands' : 'trainers'
        const relationship = current.role === 'brand' ? 'brand' : 'trainer'
        const profiles = await req.payload.find({
          collection,
          where: { owner: { equals: current.id } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
        const profile = profiles.docs[0]
        if (!profile) return
        const courses = await req.payload.find({
          collection: 'courses',
          where: { [relationship]: { equals: profile.id } } as never,
          limit: 500,
          depth: 0,
          overrideAccess: true,
        })
        await Promise.all(
          courses.docs.map((course) =>
            req.payload.update({
              collection: 'courses',
              id: course.id,
              data: { featured: course.featured } as never,
              overrideAccess: true,
            }),
          ),
        )
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'vatNumber',
      type: 'text',
      label: 'Btw-nummer',
      admin: { description: 'Professioneel btw-identificatienummer van de abonnee.' },
    },
    {
      name: 'chamberOfCommerceNumber',
      type: 'text',
      label: 'KvK- of ondernemingsnummer',
      admin: { description: 'Nederlands KvK-nummer of ander nationaal ondernemingsnummer.' },
    },
    {
      name: 'billingCompanyName',
      type: 'text',
      label: 'Bedrijfsnaam (factuur)',
    },
    {
      name: 'billingStreet',
      type: 'text',
      label: 'Straat en nummer',
    },
    {
      name: 'billingPostalCode',
      type: 'text',
      label: 'Postcode',
    },
    {
      name: 'billingCity',
      type: 'text',
      label: 'Gemeente',
    },
    {
      name: 'vatVerifiedAt',
      type: 'date',
      label: 'Btw-nummer gecontroleerd (VIES)',
      admin: { readOnly: true, description: 'Gezet wanneer het btw-nummer geldig is in VIES. Nodig voor btw verlegd.' },
    },
    {
      name: 'billingCountry',
      type: 'select',
      label: 'Facturatieland',
      defaultValue: 'BE',
      options: [
        { label: 'België', value: 'BE' },
        { label: 'Nederland', value: 'NL' },
        { label: 'Ander EU-land', value: 'EU' },
        { label: 'Buiten de EU', value: 'OTHER' },
      ],
    },
    {
      name: 'professionalBuyerConfirmed',
      type: 'checkbox',
      defaultValue: false,
      label: 'Handelt beroepsmatig',
      admin: { description: 'Bevestigt dat de abonnee in het kader van een beroeps- of bedrijfsactiviteit handelt.' },
    },
    {
      name: 'professionalBuyerConfirmedAt',
      type: 'date',
      admin: { readOnly: true, description: 'Datum waarop de B2B-verklaring werd bevestigd.' },
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'trainer',
      saveToJWT: true,
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Trainer', value: 'trainer' },
        { label: 'Brand', value: 'brand' },
      ],
      access: {
        // Only admins can change roles
        update: adminOnlyField,
      },
      admin: {
        // Non-admins see this field as read-only
        readOnly: false,
        condition: () => true,
      },
    },
    {
      // Opleider (trainer) tier ladder. Brand accounts use `brandTier` instead.
      name: 'subscriptionTier',
      type: 'select',
      defaultValue: 'basis',
      saveToJWT: true,
      options: [
        { label: 'Lite (€19/maand of €180/jaar)', value: 'basis' },
        { label: 'Premium (€45/maand of €420/jaar)', value: 'medium' },
        { label: 'Ultimate (€79/maand of €708/jaar)', value: 'premium' },
      ],
      access: {
        update: adminOnlyField,
      },
      admin: {
        position: 'sidebar',
        description: 'Opleider-abonnement (individuele trainer).',
        condition: (data) => (data as { role?: string })?.role !== 'brand',
      },
    },
    {
      // Merk & Leverancier (brand) tier ladder - separate product from Opleider.
      name: 'brandTier',
      type: 'select',
      defaultValue: 'partner_listing',
      saveToJWT: true,
      options: [
        { label: 'Partner Lite (€29/maand of €276/jaar)', value: 'partner_listing' },
        { label: 'Partner Premium (€59/maand of €540/jaar)', value: 'partner_professional' },
        { label: 'Partner Ultimate (€99/maand of €948/jaar)', value: 'partner_premium' },
      ],
      access: {
        update: adminOnlyField,
      },
      admin: {
        position: 'sidebar',
        description: 'Merk & Leverancier-abonnement.',
        condition: (data) => (data as { role?: string })?.role === 'brand',
      },
    },
    {
      name: 'subscriptionStatus',
      type: 'select',
      defaultValue: 'inactive',
      saveToJWT: true,
      options: [
        { label: 'Actief', value: 'active' },
        { label: 'Wacht op betaling', value: 'pending_payment' },
        { label: 'Inactief', value: 'inactive' },
        { label: 'Geannuleerd', value: 'canceled' },
        { label: 'Verlopen', value: 'past_due' },
      ],
      access: {
        update: adminOnlyField,
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'subscriptionExpiresAt',
      type: 'date',
      access: {
        update: adminOnlyField,
      },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Vervaldatum abonnement',
      },
    },
    {
      name: 'subscriptionBillingCycle',
      type: 'select',
      defaultValue: 'yearly',
      options: [
        { label: 'Jaarlijks', value: 'yearly' },
        { label: 'Maandelijks', value: 'monthly' },
      ],
      access: { update: adminOnlyField },
      admin: { position: 'sidebar', description: 'Gekozen betalingsfrequentie.' },
    },
    {
      name: 'subscriptionCommitment',
      type: 'select',
      defaultValue: 'annual',
      options: [
        { label: 'Jaarverbintenis', value: 'annual' },
        { label: 'Maandelijks opzegbaar', value: 'cancel_anytime' },
      ],
      access: { update: adminOnlyField },
      admin: { position: 'sidebar', description: 'Voorwaarden die golden bij het afsluiten.' },
    },
    {
      name: 'subscriptionTrialEndsAt',
      type: 'date',
      access: { update: adminOnlyField },
      admin: { hidden: true, readOnly: true, description: 'Verouderd veld; Blissify 2.0 heeft geen proefperiode.' },
    },
    {
      name: 'subscriptionMinimumEndsAt',
      type: 'date',
      access: { update: adminOnlyField },
      admin: { position: 'sidebar', readOnly: true, description: 'Vroegste opzegdatum bij een jaarverbintenis.' },
    },
    {
      name: 'subscriptionStartedAt',
      type: 'date',
      access: { update: adminOnlyField },
      admin: { position: 'sidebar', readOnly: true, description: 'Start van de huidige abonnementsperiode.' },
    },
    {
      name: 'subscriptionCancelAtPeriodEnd',
      type: 'checkbox',
      defaultValue: false,
      access: { update: adminOnlyField },
      admin: { position: 'sidebar', readOnly: true, description: 'Automatische verlenging werd stopgezet.' },
    },
    {
      name: 'subscriptionCanceledAt',
      type: 'date',
      access: { update: adminOnlyField },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'pendingSubscriptionTier',
      type: 'select',
      options: [
        { label: 'Lite', value: 'basis' },
        { label: 'Premium', value: 'medium' },
        { label: 'Ultimate', value: 'premium' },
        { label: 'Partner Lite', value: 'partner_listing' },
        { label: 'Partner Premium', value: 'partner_professional' },
        { label: 'Partner Ultimate', value: 'partner_premium' },
      ],
      access: { update: adminOnlyField },
      admin: { position: 'sidebar', readOnly: true, description: 'Downgrade die bij de volgende verlenging ingaat.' },
    },
    {
      name: 'pendingSubscriptionBillingCycle',
      type: 'select',
      options: [
        { label: 'Jaarlijks', value: 'yearly' },
        { label: 'Maandelijks', value: 'monthly' },
      ],
      access: { update: adminOnlyField },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'pendingSubscriptionEffectiveAt',
      type: 'date',
      access: { update: adminOnlyField },
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'subscriptionInactiveSince',
      type: 'date',
      access: { update: adminOnlyField },
      admin: { position: 'sidebar', readOnly: true, description: 'Start van de bewaartermijn van twaalf maanden.' },
    },
    {
      name: 'weeklyReportOptOut',
      type: 'checkbox',
      defaultValue: false,
      label: 'Geen weekrapport ontvangen',
      admin: { position: 'sidebar', description: 'Aangevinkt via de link "Weekrapport stopzetten" in de e-mail.' },
    },
    {
      name: 'weeklyReportSentAt',
      type: 'date',
      access: { update: adminOnlyField },
      admin: { position: 'sidebar', readOnly: true, description: 'Laatste weekrapport.' },
    },
    {
      name: 'mollieCustomerId',
      type: 'text',
      access: { read: adminOnlyField, update: adminOnlyField },
      admin: { position: 'sidebar', readOnly: true, description: 'Mollie Customer ID (auto-ingevuld)' },
    },
    {
      name: 'mollieSubscriptionId',
      type: 'text',
      access: { read: adminOnlyField, update: adminOnlyField },
      admin: { position: 'sidebar', readOnly: true, description: 'Mollie Subscription ID (auto-ingevuld)' },
    },
    {
      name: 'responseTemplates',
      type: 'array',
      maxRows: 10,
      label: 'Antwoordsjablonen',
      access: {
        create: premiumTemplateField,
        read: premiumTemplateField,
        update: premiumTemplateField,
      },
      admin: {
        description: 'Meerdere antwoordsjablonen voor aanvragen. Alleen beschikbaar in Premium.',
      },
      fields: [
        { name: 'name', type: 'text', required: true, label: 'Naam' },
        { name: 'subject', type: 'text', required: true, label: 'Onderwerp' },
        { name: 'body', type: 'textarea', required: true, label: 'Bericht' },
      ],
    },
  ],
}
