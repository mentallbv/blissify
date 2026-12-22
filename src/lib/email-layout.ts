/**
 * Branded e-mail layout (Blissify palette), shared by the transactional mails
 * (Resend), the weekly newsletter and the Mailchimp flow e-mails. Tables and
 * inline styles, because mail clients ignore modern CSS. Salsify loads where
 * web fonts are supported (Apple Mail); elsewhere Georgia takes over.
 */
const C = { slate: '#5A697C', ink: '#3F4B5A', mist: '#E1E6EA', rose: '#8A5A4D', sand: '#E6D7CC', lilac: '#E6DAE5', meta: '#5F5866', body: '#2C3440' }
const DISPLAY = "Salsify,Georgia,'Times New Roman',serif"
const UI = "'DM Sans',Arial,Helvetica,sans-serif"

/** Escapes HTML, and Mailchimp merge tags typed by users (*|...|*). */
export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)
    .replace(/\*\|/g, '*&#124;')
    .replace(/\|\*/g, '&#124;*')
}

export const paragraph = (text: string) => `<p style="margin:0 0 16px;font-family:${UI};font-size:15px;line-height:1.7;color:${C.body}">${esc(text)}</p>`

export const heading = (text: string) => `<h2 style="margin:28px 0 12px;font-family:${DISPLAY};font-weight:400;font-size:23px;line-height:1.25;color:${C.ink}">${esc(text)}</h2>`

export const button = (label: string, url: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td style="background:${C.ink};border-radius:999px"><a href="${esc(url)}" style="display:inline-block;padding:14px 28px;font-family:${UI};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">${esc(label)}</a></td></tr></table>`

/** Numbered or titled steps. */
export const steps = (items: { title: string; text: string }[]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0">${items
    .map(
      (s, i) =>
        `<tr><td width="48" valign="top" style="padding:10px 0"><div style="width:32px;height:32px;border-radius:16px;background:${C.lilac};text-align:center;font-family:${DISPLAY};font-size:17px;line-height:32px;color:${C.ink}">${i + 1}</div></td><td valign="top" style="padding:10px 0;font-family:${UI};font-size:15px;line-height:1.6;color:${C.body}"><strong style="color:${C.ink}">${esc(s.title)}</strong><br>${esc(s.text)}</td></tr>`,
    )
    .join('')}</table>`

export type EmailCard = { title: string; meta: string; url: string; image?: string | null; price?: string }

export const cards = (items: EmailCard[]) =>
  items
    .map(
      (c) =>
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px;border:1px solid ${C.sand};border-radius:8px"><tr>${
          c.image && /^https:\/\//.test(c.image) && !/\.svg($|\?)/i.test(c.image)
            ? `<td width="112" valign="top" style="padding:12px 0 12px 12px"><img src="${esc(c.image)}" width="100" height="76" alt="" style="display:block;width:100px;height:76px;object-fit:cover;border-radius:6px"></td>`
            : ''
        }<td valign="top" style="padding:12px 16px;font-family:${UI};font-size:13px;line-height:1.5;color:${C.meta}"><a href="${esc(c.url)}" style="font-size:16px;font-weight:600;line-height:1.35;color:${C.ink};text-decoration:none">${esc(c.title)}</a><br>${esc(c.meta)}${c.price ? `<br><strong style="color:${C.rose}">${esc(c.price)}</strong>` : ''}</td></tr></table>`,
    )
    .join('')

export const quote = (text: string, by: string, rating: number) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px"><tr><td style="background:${C.lilac};border-radius:8px;padding:18px 20px;font-family:${UI};font-size:15px;line-height:1.6;color:${C.body}"><span style="color:${C.rose};letter-spacing:2px">${'★'.repeat(Math.round(rating))}</span><br>${esc(text)}<br><span style="font-size:13px;color:${C.meta}">${esc(by)}</span></td></tr></table>`

export const stats = (rows: { label: string; value: number; previous: number }[]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;border-top:1px solid ${C.sand}">${rows
    .map((r) => {
      const d = r.value - r.previous
      const trend = d === 0 ? 'gelijk aan vorige week' : `${d > 0 ? '▲' : '▼'} ${Math.abs(d)} t.o.v. vorige week`
      return `<tr><td style="padding:13px 0;border-bottom:1px solid ${C.sand};font-family:${UI};font-size:15px;color:${C.body}">${esc(r.label)}<br><span style="font-size:12px;color:${C.meta}">${trend}</span></td><td align="right" style="padding:13px 0;border-bottom:1px solid ${C.sand};font-family:${DISPLAY};font-size:26px;color:${C.ink}">${r.value.toLocaleString('nl-BE')}</td></tr>`
    })
    .join('')}</table>`

/** Wraps content blocks. `footer` is trusted HTML (unsubscribe links, merge tags). */
export function emailLayout(opts: { siteUrl: string; title?: string; preheader?: string; content: string; footer?: string }): string {
  const { siteUrl, title, preheader, content, footer } = opts
  return `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title || 'Blissify')}</title><style>@font-face{font-family:Salsify;src:url(${siteUrl}/fonts/salsify.woff) format('woff')}@media(max-width:480px){.bl-pad{padding-left:22px!important;padding-right:22px!important}}</style></head><body style="margin:0;padding:0;background:${C.mist}">${
    preheader ? `<div style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</div>` : ''
  }<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.mist}"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden"><tr><td align="center" style="background:${C.slate};padding:26px"><a href="${siteUrl}" style="font-family:${DISPLAY};font-size:30px;color:#ffffff;text-decoration:none"><img src="${siteUrl}/brand/email-logo.png" width="150" alt="Blissify" style="display:block;border:0;width:150px;height:auto"></a></td></tr><tr><td class="bl-pad" style="padding:36px 40px 28px">${
    title ? `<h1 style="margin:0 0 18px;font-family:${DISPLAY};font-weight:400;font-size:30px;line-height:1.2;color:${C.ink}">${esc(title)}</h1>` : ''
  }${content}</td></tr><tr><td class="bl-pad" style="background:${C.sand};padding:22px 40px;font-family:${UI};font-size:12px;line-height:1.7;color:${C.ink}">Blissify, het platform voor beauty- en wellnessprofessionals in België en Nederland.${footer ? `<br>${footer}` : ''}</td></tr></table></td></tr></table></body></html>`
}
