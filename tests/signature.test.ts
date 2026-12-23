import { afterEach, describe, expect, it, vi } from 'vitest'
import brandFile from '@/brand/brand.json'
import { signatureDesigns } from '@/designs/signatures'
import { siteUrl } from '@/lib/env'
import { logoSize, signatureText } from '@/lib/signature'

const svg = (attributes: string) => `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" ${attributes}></svg>`)}`
const brand = { ...brandFile, logo: svg('viewBox="0 0 30 30"') }
const logoUrl = 'https://toolbox.example.com/brand-logo.png'
const person = { name: 'Anna Berg', jobTitle: 'Marketing manager', phone: '+354 (555) 01-42', email: 'anna@brekkacoffee.example' }

afterEach(() => vi.unstubAllEnvs())

describe.each(signatureDesigns)('$name', (design) => {
  const html = (changes: Partial<typeof person> = {}) => design.html({ person: { ...person, ...changes }, brand, logoUrl })

  it('escapes everything a person types', () => {
    const bad = `"><script>alert('x')</script> & co`
    const out = html({ name: bad, jobTitle: bad, phone: `${bad} 5`, email: `a"<b>&@x.example` })
    expect(out).not.toContain('<script')
    expect(out).not.toContain('<b>')
    expect(out).not.toContain("alert('x')")
    expect(out).toContain('&#34;&#62;&#60;script&#62;alert(&#39;x&#39;)&#60;/script&#62; &#38; co')
    for (const [, href] of out.matchAll(/href="([^"]*)"/g)) expect(href).toMatch(/^(tel:[\d+]+|mailto:[^"<>]+)$/)
  })

  it('links the phone with digits and + only, and the email', () => {
    expect(html()).toContain('href="tel:+3545550142"')
    expect(html()).toContain('>+354 (555) 01-42</a>')
    expect(html()).toContain('href="mailto:anna@brekkacoffee.example"')
  })

  it('leaves no empty row', () => {
    for (const out of [html({ jobTitle: '' }), html({ phone: '' }), html({ name: '', jobTitle: '', phone: '' })]) {
      expect(out).not.toMatch(/<br>\s*<br>/)
      expect(out).not.toMatch(/<br>\s*<\/td>/)
      expect(out).not.toMatch(/<td[^>]*>\s*<br>/)
      expect(out).not.toMatch(/<strong[^>]*><\/strong>/)
      expect(out).not.toContain(', Brekka Coffee, ')
    }
    expect(html({ phone: '' })).not.toContain('tel:')
    expect(html({ jobTitle: '' })).not.toContain(', Brekka Coffee')
  })

  it('keeps the longest values whole, in tables with Arial behind the brand font', () => {
    const long = { name: 'W'.repeat(100), jobTitle: 'Þ'.repeat(100), phone: '1'.repeat(40) }
    const out = html(long)
    for (const value of Object.values(long)) expect(out).toContain(value)
    expect(out).toMatch(/^<table/)
    expect(out).toContain("font-family:'Figtree',Arial")
    expect(out).toContain('overflow-wrap:anywhere')
    expect(out).not.toMatch(/<(style|div|link|script)\b/)
  })

  it('has only full https addresses for pictures, with size and alt text', () => {
    for (const [img] of html().matchAll(/<img[^>]*>/g)) expect(img).toMatch(/src="https:\/\/[^"]+" width="\d+" height="\d+" alt="Brekka Coffee"/)
  })
})

it('puts the full logo address in the signature with a logo', () => {
  vi.stubEnv('SITE_URL', 'https://toolbox.example.com/')
  const url = `${siteUrl()}/brand-logo.png`
  expect(signatureDesigns[0].html({ person, brand, logoUrl: url })).toContain(`src="${logoUrl}"`)
})

it('keeps the shape of the logo', () => {
  expect(logoSize(svg('viewBox="0 0 30 30"'))).toEqual({ width: 72, height: 72 })
  expect(logoSize(svg('width="300" height="150"'))).toEqual({ width: 144, height: 72 })
  expect(logoSize(svg('viewBox="0 0 500 100"'))).toEqual({ width: 180, height: 36 })
  const png = String.fromCharCode(137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 1, 44, 0, 0, 0, 100)
  expect(logoSize(`data:image/png;base64,${btoa(png)}`)).toEqual({ width: 180, height: 60 })
})

it('writes plain text without empty lines', () => {
  expect(signatureText({ ...person, jobTitle: '', phone: '' }, brand)).toBe('Anna Berg\nBrekka Coffee\nanna@brekkacoffee.example')
})
