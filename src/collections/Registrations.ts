import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access'

/** In-platform course sign-ups. Moved from Supabase to Neon (Dec 2026). */
export const Registrations: CollectionConfig = {
  slug: 'registrations',
  labels: { singular: 'Inschrijving', plural: 'Inschrijvingen' },
  admin: { group: 'Beheer', useAsTitle: 'name', defaultColumns: ['name', 'email', 'target', 'participantCount', 'createdAt'] },
  access: { read: isAdmin, create: () => false, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'target', type: 'text', required: true, index: true, label: 'Opleiding (id)' },
    { name: 'name', type: 'text', required: true },
    { name: 'email', type: 'text', required: true },
    { name: 'phone', type: 'text' },
    { name: 'participantCount', type: 'number' },
    { name: 'supabaseId', type: 'text', unique: true, admin: { readOnly: true } },
  ],
}
