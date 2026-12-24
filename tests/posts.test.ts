import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fileName } from '@/app/(site)/[brand]/social-post/file-name'
import { MAX_REQUEST } from '@/app/api/posts/check'
import { POST } from '@/app/api/posts/route'
import { postDesigns } from '@/designs/posts'
import { forBrand } from '@/lib/for-brand'
import { sampleValues } from '@/lib/samples'
import { sizes, type SizeId } from '@/lib/sizes'
import { brand, brands } from './any-brand'

let refused: Response | undefined
vi.mock('@/lib/session', () => ({
  requireToolApi: async () => (refused ? { refused } : { person: {} }),
  brandOf: async (_: unknown, id: string) => (await import('@/lib/brand')).getBrand(id),
}))

const jpeg = `data:image/jpeg;base64,${readFileSync('public/sample/photo.jpg', 'base64')}`
const realFetch = globalThis.fetch
const outside: string[] = []
beforeEach(() =>
  vi.stubGlobal('fetch', async (address: string | URL) => {
    if (String(address).startsWith('data:')) return realFetch(address) // the image library unpacks a part of itself this way
    outside.push(String(address))
    throw new Error('Nothing may be fetched')
  }),
)
afterEach(() => {
  expect(outside.splice(0)).toEqual([])
  refused = undefined
  vi.unstubAllGlobals()
})

const send = (body: unknown, headers = {}) => POST(new Request('https://toolbox.example.com/api/posts', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }))
const place = { naturalWidth: 1600, naturalHeight: 1600, x: 0.2, y: 0.9, zoom: 1.5 }
// A sample design may be limited to one brand.
const brandFor = (design: string) => (brands.find(({ id }) => forBrand(postDesigns, id).some((d) => d.id === design)) ?? brand)
const headline = { brand: brandFor('headline').id, design: 'headline', size: 'square', values: { photo: jpeg, headline: 'Hello', small: 'You' }, places: { photo: place } }
const withValues = (values: object) => ({ ...headline, values: { ...headline.values, ...values } })
const withPlace = (change: object) => ({ ...headline, places: { photo: { ...place, ...change } } })

describe('making a post', () => {
  for (const brand of brands) for (const design of forBrand(postDesigns, brand.id))
    it(`makes ${design.name} for ${brand.name} in every size`, async () => {
      const photos = design.fields.filter((field) => field.type === 'photo')
      const values = { ...sampleValues(design, 'long'), ...Object.fromEntries(photos.map(({ id }) => [id, jpeg])) }
      const places = Object.fromEntries(photos.map(({ id }) => [id, place]))
      for (const size of design.sizes) {
        const answer = await send({ brand: brand.id, design: design.id, size, values, places })
        expect(answer.headers.get('content-type')).toBe('image/png')
        const { width, height } = await sharp(Buffer.from(await answer.arrayBuffer())).metadata()
        expect({ width, height }).toEqual({ width: sizes[size as SizeId].width, height: sizes[size as SizeId].height })
      }
    }, 30_000)

  it('draws every letter in the font, and leaves out the rest, without going online', async () => {
    const letters = Object.keys(brandFor('quote').letters[400]).map((code) => String.fromCodePoint(Number(code))).join('')
    const texts = [...(letters.match(/.{1,60}/gsu) ?? []), 'Kaffi ☕ αβγ 漢字 👩‍👩‍👧 1️⃣ ™ © x̂ x̀ \u202e\u0000 é', '😀😀']
    for (const text of texts) {
      const answer = await send({ brand: brandFor('quote').id, design: 'quote', size: 'wide', values: { quote: text, who: '' }, places: {} })
      expect(answer.status, text).toBe(200)
    }
  }, 60_000)

  it('counts letters the way the browser does', async () => {
    expect((await send(withValues({ headline: '😀'.repeat(30) }))).status).toBe(200)
    expect((await send(withValues({ headline: '😀'.repeat(30) + 'a' }))).status).toBe(400)
  })

  it('takes a PNG photo', async () => {
    const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#123456' } }).png().toBuffer()
    const body = { ...withValues({ photo: `data:image/png;base64,${png.toString('base64')}` }), places: { photo: { ...place, naturalWidth: 40, naturalHeight: 30 } } }
    expect((await send(body)).status).toBe(200)
  })
})

describe('refusing a post', () => {
  const pngStart = `data:image/png;base64,${Buffer.from('not a png at all, but long enough').toString('base64')}`
  // The same photo with its real size hidden behind a false one of 10 x 10.
  const photo = Buffer.from(jpeg.split(',')[1], 'base64')
  const falseSize = Buffer.from([0xff, 0xc0, 0, 17, 8, 0, 10, 0, 10, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1])
  const hidden = (...start: Buffer[]) => ({
    ...withPlace({ naturalWidth: 10, naturalHeight: 10 }),
    values: { ...headline.values, photo: `data:image/jpeg;base64,${Buffer.concat([photo.subarray(0, 2), ...start, photo.subarray(2)]).toString('base64')}` },
  })
  const hiddenSizes = { 'a photo with two sizes': hidden(falseSize), 'a photo with a filler byte': hidden(Buffer.from([0xff]), falseSize) }
  const bad: Record<string, unknown> = {
    'an unknown design': { ...headline, design: 'nope' },
    'a name every object has': { ...headline, design: 'constructor' },
    'an unknown brand': { ...headline, brand: 'nope' },
    'a brand name every object has': { ...headline, brand: 'constructor' },
    'no brand': { ...headline, brand: undefined },
    'an unknown size': { ...headline, size: 'poster' },
    'an extra key': { ...headline, extra: 1 },
    'an extra field': withValues({ extra: 'x' }),
    'a missing field': { ...headline, values: { photo: jpeg, headline: 'Hello' } },
    'a text that is too long': withValues({ headline: 'a'.repeat(61) }),
    'a choice that does not exist': { brand: brandFor('stamp').id, design: 'stamp', size: 'square', values: { photo: jpeg, stamp: 'New', corner: 'Middle' }, places: { photo: place } },
    'a web address as photo': withValues({ photo: 'https://example.com/a.jpg' }),
    'a local address as photo': withValues({ photo: 'http://169.254.169.254/latest' }),
    'an SVG photo': withValues({ photo: 'data:image/svg+xml;base64,PHN2Zy8+' }),
    'a file that only says it is a PNG': withValues({ photo: pngStart }),
    'a JPG that says it is a PNG': withValues({ photo: jpeg.replace('jpeg', 'png') }),
    'a photo with something after it': withValues({ photo: `${jpeg}"/><image href="http://example.com"/>` }),
    'a wrong photo size': withPlace({ naturalWidth: 1599 }),
    'a photo outside the box': withPlace({ x: 1.1 }),
    ...hiddenSizes,
    'too much zoom': withPlace({ zoom: 50 }),
    'no photo position': { ...headline, places: {} },
    'a list': [],
    nothing: null,
    'broken text': '{"design":',
  }
  for (const [name, body] of Object.entries(bad))
    it(`refuses ${name}`, async () => {
      const answer = await send(body)
      expect(answer.status).toBe(400)
      expect((await answer.json()).error).toMatch(/\w/)
    })

  it('refuses a request that is too large, also when it does not say so', async () => {
    const big = 'a'.repeat(MAX_REQUEST + 1)
    expect((await send(big)).status).toBe(413)
    expect((await send('{}', { 'content-length': String(MAX_REQUEST + 1) })).status).toBe(413)
  })

  it('checks sign-in before anything else', async () => {
    refused = Response.json({ error: 'Please sign in again.' }, { status: 401 })
    expect((await send('not even JSON')).status).toBe(401)
  })
})

it('makes safe file names', () => {
  expect(fileName('Brekka Coffee', 'headline', 'square')).toBe('brekka-coffee-headline-square.png')
  expect(fileName('Þórður & Æsa / ehf.', 'offer', 'wide')).toBe('thordur-aesa-ehf-offer-wide.png')
  expect(fileName('../Ωμέγα', 'offer', 'wide')).toBe('offer-wide.png')
})
