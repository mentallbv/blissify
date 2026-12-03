import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access'

/**
 * Page views and clicks for the provider dashboards. Moved from Supabase to
 * Neon (Dec 2026). Same columns as before: `target` holds a course id or
 * "<kind>:<id>", trainerId/brandId the profile the event counts towards.
 */
export const AnalyticsEvents: CollectionConfig = {
  slug: 'analytics-events',
  labels: { singular: 'Analytics-event', plural: 'Analytics-events' },
  admin: { hidden: true },
  access: { read: isAdmin, create: () => false, update: () => false, delete: isAdmin },
  fields: [
    { name: 'eventType', type: 'text', required: true, index: true },
    { name: 'target', type: 'text', index: true },
    { name: 'trainerId', type: 'text', index: true },
    { name: 'brandId', type: 'text', index: true },
    { name: 'supabaseId', type: 'text', unique: true, admin: { readOnly: true } },
  ],
}
