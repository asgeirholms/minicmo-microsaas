import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { postDesigns } from '@/designs/posts'
import { checkLetters, photoRect, type PhotoPlace, type PostDesign } from '@/lib/design'
import { fitText } from '@/lib/fit-text'
import { contrast } from '@/lib/colors'
import { sampleValues, textIds } from '@/lib/samples'
import { sizes, type SizeId } from '@/lib/sizes'
import { signatureDesigns } from '@/designs/signatures'
import { forBrand } from '@/lib/for-brand'
import { brand, brands, svg } from './any-brand'



describe('sample texts', () => {
  const unknown = { fields: [{ id: 'never-seen', label: 'Something new', type: 'text', maxLength: 37 }] } as Pick<PostDesign, 'fields'>
  it('fills every field to its limit in the long version, and never goes over', () => {
    for (const design of [...postDesigns, unknown])
      for (const field of design.fields) {
        if (field.type !== 'text') continue
        for (const id of textIds) expect(sampleValues(design, id)[field.id].length, `${id} ${field.id}`).toBeLessThanOrEqual(field.maxLength)
        expect(sampleValues(design, 'long')[field.id].length, field.id).toBe(field.maxLength)
      }
  })
})

describe.each(brands)('every $name design in every size', (brand) => {
  const look = (design: PostDesign, size: SizeId, values: Record<string, string>, places?: Record<string, PhotoPlace>, by = brand) =>
    renderToStaticMarkup(<design.Look size={size} width={sizes[size].width} height={sizes[size].height} brand={by} values={values} places={places} />)
  for (const design of forBrand(postDesigns, brand.id)) {
    const fill = (text: (maxLength: number) => string) => ({ ...sampleValues(design), ...Object.fromEntries(design.fields.flatMap((f) => (f.type === 'text' ? [[f.id, text(f.maxLength)]] : []))) })
    const short = sampleValues(design)
    const cases = {
      ...Object.fromEntries(textIds.map((id) => [id, sampleValues(design, id)])),
      widest: fill((max) => 'W'.repeat(max)),
      'one letter': fill(() => 'a'),
    }
    for (const size of design.sizes) {
      for (const [id, values] of Object.entries(cases))
        it(`${design.name}, ${size}, ${id} text fits`, () => {
          const html = look(design, size, values)
          expect(html).toContain('data-fit="yes"')
          expect(html).not.toContain('data-fit="no"')
        })
      it(`${design.name}, ${size}, works while the fields are empty`, () => {
        expect(look(design, size, fill(() => ''))).not.toMatch(/undefined|NaN/)
      })
      it(`${design.name}, ${size}, has only letters from the brand font`, () => {
        const text = look(design, size, short).replace(/<[^>]*>/g, ' ')
        expect(checkLetters(text, brand).missing).toEqual([])
      })
    }
    it(`${design.name} also works for a brand with light colours, a wide logo and a long name`, () => {
      const colors = { primary: '#ffe45c', accent: '#1b1b3a', soft: '#20304f', ink: '#101010', paper: '#ffffff' }
      const other = { ...brand, name: 'Wonderful Wholesale Warehouse Company of the North', logo: svg('viewBox="0 0 500 100"'), colors }
      for (const size of design.sizes) {
        const html = look(design, size, sampleValues(design, 'long'), undefined, other)
        expect(html, size).not.toContain('data-fit="no"')
        const backgrounds = Object.values(colors).filter((c) => html.includes(`background:${c}`))
        for (const [, color] of html.matchAll(/[;"]color:(#[0-9a-f]{6})/gi)) expect(Math.max(...backgrounds.map((b) => contrast(color, b))), `${size} ${color}`).toBeGreaterThanOrEqual(4.5)
      }
    })
    for (const field of design.fields)
      if (field.type === 'photo')
        it(`${design.name} lets staff move the photo "${field.label}"`, () => {
          for (const size of design.sizes) {
            const at = (x: number) => look(design, size, short, { [field.id]: { naturalWidth: 1600, naturalHeight: 1600, x, y: 0.5, zoom: 2 } })
            expect(at(0), size).not.toBe(at(1))
          }
        })
  }
})

describe('photo position', () => {
  const photo = { naturalWidth: 1600, naturalHeight: 1200, x: 0.5, y: 0.5, zoom: 1 }
  it('fills the box and starts in the middle', () => {
    expect(photoRect(1080, 1080, photo)).toEqual({ width: 1440, height: 1080, left: -180, top: 0 })
  })
  it('never shows an empty edge', () => {
    for (const x of [0, 1]) for (const y of [0, 1]) for (const zoom of [1, 1.37, 4]) for (const [width, height] of [[600, 630], [1080, 1920], [1080, 233]]) {
      const rect = photoRect(width, height, { ...photo, x, y, zoom })
      expect(Math.max(rect.left, rect.top)).toBeLessThanOrEqual(0)
      expect(rect.left + rect.width).toBeGreaterThanOrEqual(width)
      expect(rect.top + rect.height).toBeGreaterThanOrEqual(height)
    }
  })
})

describe('letters', () => {
  it('leaves out what the font cannot draw, and says which', () => {
    expect(checkLetters('Þór ☕ is\nhere 👩‍👩‍👧 αβ ☕', brand)).toEqual({ text: 'Þór is here ', missing: ['☕', '👩‍👩‍👧', 'α', 'β'] })
  })
  it('puts loose accents together', () => expect(checkLetters('e\u0301', brand)).toEqual({ text: 'é', missing: [] }))
})

describe('fitText', () => {
  it('keeps words whole when it can', () => {
    expect(fitText('Þorláksmessukaffi', { brand, width: 600, height: 200, max: 120, min: 20, weight: 700 }).lines).toEqual(['Þorláksmessukaffi'])
  })
  it('leaves no short word alone on a line', () => {
    const box = { brand, width: 496, height: 360, max: 92, min: 40, weight: 700 } as const
    expect(fitText('Fresh roast on Saturday', box).lines).not.toContain('on')
  })
  it('keeps a price on one line', () => {
    const box = { brand, width: 936, height: 480, max: 420, min: 90, weight: 700, lineHeight: 1, oneLine: true } as const
    for (const price of ['1.249.990 kr', '2.490 kr.', '$12']) expect(fitText(price, box).lines).toEqual([price])
  })
  it('says when text cannot fit', () => {
    expect(fitText('far too much text', { brand, width: 50, height: 20, max: 40, min: 30, weight: 700 }).fits).toBe(false)
  })
})

it('every brand has designs, and every design is for a brand that exists', () => {
  for (const { id } of brands) for (const designs of [forBrand(postDesigns, id), forBrand(signatureDesigns, id)]) expect(designs.length, id).toBeGreaterThan(0)
  for (const design of [...postDesigns, ...signatureDesigns]) for (const id of design.brands ?? []) expect(brands.map((b) => b.id), design.name).toContain(id)
  expect(forBrand([{ id: 'a' }, { id: 'b', brands: ['x'] }, { id: 'c', brands: ['y'] }], 'x').map(({ id }) => id)).toEqual(['a', 'b'])
})
