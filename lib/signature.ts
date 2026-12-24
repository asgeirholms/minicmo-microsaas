// The parts every signature design shares. It runs in the browser too, for the live preview.
import { readableOn } from './colors'
import type { Brand } from './design'

export type SignaturePerson = { name: string; jobTitle: string; phone: string; email: string }

export type SignatureDesign = {
  /** The same as the folder name. */
  id: string
  /** Lower numbers come first. */
  order?: number
  name: string
  /** Only for these brands. Leave it out when every brand may use the design. */
  brands?: string[]
  /** Table-based HTML with inline styles. Pass everything a person typed through escapeHtml. */
  html: (p: { person: SignaturePerson; brand: Brand; logoUrl: string }) => string
}

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export const fontFamily = (brand: Brand) => `'${brand.font.replace(/[^\w -]/g, '')}',Arial,Helvetica,sans-serif`

/** A colour from the brand that can be read on white. */
export const textColor = (brand: Brand) => readableOn('#ffffff', [brand.colors.primary, brand.colors.ink, '#000000'])

const link = (href: string, text: string, color: string) => `<a href="${escapeHtml(href)}" style="color:${color};text-decoration:underline">${escapeHtml(text)}</a>`

export function phoneLink(phone: string, color: string) {
  const number = phone.replace(/[^\d+]/g, '')
  return /\d/.test(number) ? link(`tel:${number}`, phone, color) : escapeHtml(phone)
}

export const emailLink = (email: string, color: string) => link(`mailto:${encodeURIComponent(email).replace('%40', '@')}`, email, color)

/** The logo's size in the signature: 72px high, or less for a very wide logo. It keeps its shape. */
export function logoSize(logo: string) {
  const data = atob(logo.slice(logo.indexOf(',') + 1))
  let width = 0
  let height = 0
  if (logo.startsWith('data:image/png')) {
    const read = (at: number) => [0, 1, 2, 3].reduce((n, i) => n * 256 + data.charCodeAt(at + i), 0)
    ;[width, height] = [read(16), read(20)]
  } else {
    const svg = data.match(/<svg\b[^>]*>/)?.[0] ?? ''
    const box = svg.match(/\sviewBox=["']([^"']+)["']/)?.[1].trim().split(/[\s,]+/).map(Number)
    const attribute = (name: string) => parseFloat(svg.match(new RegExp(`\\s${name}=["']([\\d.]+)`))?.[1] ?? '')
    ;[width, height] = box ? [box[2], box[3]] : [attribute('width'), attribute('height')]
  }
  if (!(width > 0 && height > 0)) throw new Error('The logo has no size. Give logo.svg a viewBox.')
  const scale = Math.min(72 / height, 180 / width)
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** For email programs that only take plain text. */
export const signatureText = (person: SignaturePerson, brand: Brand) =>
  [person.name, [person.jobTitle, brand.name].filter(Boolean).join(', '), person.phone, person.email].filter(Boolean).join('\n')
