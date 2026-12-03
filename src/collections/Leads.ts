import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access'

/**
 * Contact requests (opleidingen, werkruimtes, contact form, klachten).
 * Moved from Supabase to Neon (Dec 2026). Written only by the server routes;
 * providers see theirs in the dashboard, admins under Admin → Aanvragen.
 * `target` keeps the old Supabase key: a course id, "workspace:<id>",
 * "general-inquiry" or "complaint".
 */
export const Leads: CollectionConfig = {
  slug: 'leads',
  labels: { singular: 'Aanvraag', plural: 'Aanvragen' },
  admin: { hidden: true, useAsTitle: 'name' },
  access: { read: isAdmin, create: () => false, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'email', type: 'text', required: true },
    { name: 'message', type: 'textarea' },
    { name: 'target', type: 'text', required: true, index: true },
    { name: 'read', type: 'checkbox', defaultValue: false },
    { name: 'supabaseId', type: 'text', unique: true, admin: { readOnly: true } },
  ],
}
