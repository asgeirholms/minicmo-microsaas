import { readableOn } from '@/lib/colors'
import { BrandMark, FitText, type PostDesign } from '@/lib/design'

export const design: PostDesign = {
  id: 'offer',
  order: 30,
  name: 'Weekly offer',
  sizes: ['square', 'portrait', 'story', 'wide'],
  fields: [
    { id: 'product', label: 'Product', type: 'text', maxLength: 40 },
    { id: 'price', label: 'Price', type: 'text', maxLength: 12 },
    { id: 'until', label: 'Valid until', type: 'text', maxLength: 40 },
  ],
  Look({ size, width, height, brand, values }) {
    const wide = size === 'wide'
    const pad = wide ? 52 : 72
    const inner = width - pad * 2
    const ink = readableOn(brand.colors.accent, [brand.colors.ink, brand.colors.paper])
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width,
          height,
          padding: size === 'story' ? `270px ${pad}px` : pad,
          background: brand.colors.accent,
          fontFamily: brand.font,
        }}
      >
        <FitText brand={brand} text={values.product} color={ink} width={inner} height={wide ? 100 : 180} max={wide ? 64 : 84} min={40} weight={700} />
        <FitText brand={brand} text={values.price} color={ink} width={inner} height={wide ? 270 : 480} max={wide ? 250 : 420} min={90} weight={700} lineHeight={1} letterSpacing={-0.03} oneLine />
        <div style={{ display: 'flex', flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', width: inner }}>
          <FitText brand={brand} text={values.until} color={ink} width={wide ? 700 : inner} height={76} max={46} min={26} weight={600} />
          {!wide && <div style={{ display: 'flex', height: 28 }} />}
          <BrandMark brand={brand} color={ink} width={wide ? inner - 700 : inner} />
        </div>
      </div>
    )
  },
}
