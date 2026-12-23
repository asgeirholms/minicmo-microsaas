import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { postDesigns } from '@/designs/posts'
import brand from '@/brand/brand.json'
import { fitText } from '@/lib/fit-text'
import { textIds, texts } from '@/lib/samples'
import { sizes } from '@/lib/sizes'

describe('sample texts', () => {
  it('fills every field to its limit in the long version, and never goes over', () => {
    for (const design of postDesigns)
      for (const field of design.fields) {
        if (field.type !== 'text') continue
        for (const id of textIds) expect((texts[id] as Record<string, string>)[field.id].length, `${id} ${field.id}`).toBeLessThanOrEqual(field.maxLength)
        expect((texts.long as Record<string, string>)[field.id].length, field.id).toBe(field.maxLength)
      }
  })
})

describe('every design in every size', () => {
  const widest = Object.fromEntries(postDesigns.flatMap((d) => d.fields).map((f) => [f.id, f.type === 'text' ? 'W'.repeat(f.maxLength) : f.type === 'choice' ? f.options[0] : '']))
  for (const design of postDesigns)
    for (const size of design.sizes)
      for (const [id, values] of [...Object.entries(texts), ['widest', widest]] as [string, Record<string, string>][])
        it(`${design.name}, ${size}, ${id} text fits`, () => {
          const { width, height } = sizes[size]
          const html = renderToStaticMarkup(<design.Look size={size} width={width} height={height} brand={{ ...brand, logo: '' }} values={{ ...values, photo: 'x' }} />)
          expect(html).toContain('data-fit="yes"')
          expect(html).not.toContain('data-fit="no"')
        })
})

describe('fitText', () => {
  it('keeps words whole when it can', () => {
    expect(fitText('Þorláksmessukaffi', { width: 600, height: 200, max: 120, min: 20, weight: 700 }).lines).toEqual(['Þorláksmessukaffi'])
  })
  it('leaves no short word alone on a line', () => {
    const box = { width: 496, height: 360, max: 92, min: 40, weight: 700 } as const
    expect(fitText('Fresh roast on Saturday', box).lines).not.toContain('on')
  })
  it('keeps a price on one line', () => {
    const box = { width: 936, height: 480, max: 420, min: 90, weight: 700, lineHeight: 1, oneLine: true } as const
    for (const price of ['1.249.990 kr', '2.490 kr.', '$12']) expect(fitText(price, box).lines).toEqual([price])
  })
  it('says when text cannot fit', () => {
    expect(fitText('far too much text', { width: 50, height: 20, max: 40, min: 30, weight: 700 }).fits).toBe(false)
  })
})
