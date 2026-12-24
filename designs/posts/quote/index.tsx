import { readableOn } from '@/lib/colors'
import { BrandMark, FitText, type PostDesign } from '@/lib/design'

export const design: PostDesign = {
  id: 'quote',
  order: 40,
  name: 'Team quote',
  sizes: ['square', 'portrait', 'story', 'wide'],
  fields: [
    { id: 'quote', label: 'Quote', type: 'text', maxLength: 140 },
    { id: 'who', label: 'Who said it', type: 'text', maxLength: 40 },
  ],
  Look({ size, width, height, brand, values }) {
    const wide = size === 'wide'
    const pad = wide ? 52 : 72
    const inner = width - pad * 2
    const ink = readableOn(brand.colors.soft, [brand.colors.ink, brand.colors.paper])
    const story = size === 'story'
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width,
          height,
          padding: story ? `270px ${pad}px` : pad,
          background: brand.colors.soft,
          fontFamily: brand.font,
        }}
      >
        <FitText brand={brand} text={values.quote} color={ink} width={inner} height={wide ? 370 : story ? 1000 : height - 420} max={wide ? 84 : 124} min={36} weight={600} />
        <div style={{ display: 'flex', flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', width: inner }}>
          <FitText brand={brand} text={values.who} color={readableOn(brand.colors.soft, [brand.colors.primary, brand.colors.ink, brand.colors.paper])} width={wide ? 700 : inner} height={76} max={44} min={28} weight={700} />
          {!wide && <div style={{ display: 'flex', height: 28 }} />}
          <BrandMark brand={brand} color={ink} width={wide ? inner - 700 : inner} />
        </div>
      </div>
    )
  },
}
