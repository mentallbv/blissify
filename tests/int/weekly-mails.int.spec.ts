import { describe, expect, it } from 'vitest'
import { newsletterMail, topicsWithNews, type NewsletterData } from '../../src/lib/email-content'
import { countActivity } from '../../src/lib/provider-activity'
import { periodLabel, startOfWeek, weekKey } from '../../src/lib/week'

const empty: NewsletterData = { topCourses: [], newCourses: [], reviews: [], workspaces: [], vacancies: [] }
const card = { title: 'Massage', meta: 'Salon · Gent', url: 'https://x.test/a' }
const ev = (o: object) => ({ id: '1', event_type: 'profile_view', payload_course_id: null, payload_trainer_id: null, payload_brand_id: null, created_at: '', ...o })

describe('weekly mails', () => {
  it('sends nothing when only recurring top courses are available', () => {
    expect(topicsWithNews({ ...empty, topCourses: [card] })).toEqual([])
    expect(topicsWithNews({ ...empty, vacancies: [card] })).toEqual(['Vacatures'])
  })
  it('only renders blocks with news and neutralises merge tags in titles', () => {
    const { html } = newsletterMail('https://x.test', { ...empty, vacancies: [{ ...card, title: '<b>*|EMAIL|*' }] })
    expect(html).toContain('*|INTERESTED:Interesses:Vacatures|*')
    expect(html).not.toContain('Interesses:Opleidingen')
    expect(html).not.toContain('*|EMAIL|*')
    expect(html).not.toContain('<b>')
    expect(html).toContain('*|UNSUB|*')
  })
  it('credits activity to the right provider', () => {
    const lead = { id: '1', name: '', email: '', message: null, read: false, created_at: '', payload_course_id: 'workspace:7' }
    const res = countActivity(
      { events: [ev({ payload_trainer_id: '3' }), ev({ event_type: 'course_view', payload_course_id: '9' }), ev({ event_type: 'apply_click', payload_course_id: 'vacancy:1', payload_brand_id: '3' })], leads: [lead, { ...lead, payload_course_id: 'complaint' }] },
      new Map([['9', 'trainer:3'], ['workspace:7', 'brand:3']]),
    )
    expect(res.get('trainer:3')).toMatchObject({ Profielweergaven: 1, Opleidingsweergaven: 1, Aanvragen: 0 })
    expect(res.get('brand:3')).toMatchObject({ Sollicitatieklikken: 1, Aanvragen: 1, Profielweergaven: 0 })
  })
  it('uses Monday to Sunday weeks', () => {
    const sunday = new Date('2026-12-27T23:00:00Z')
    expect(weekKey(sunday)).toBe('2026-12-21')
    expect(periodLabel(startOfWeek(sunday), new Date('2026-12-28T00:00:00Z'))).toBe('21 december tot 27 december')
  })
})
