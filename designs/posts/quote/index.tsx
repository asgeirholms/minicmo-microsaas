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
        <FitText text={values.quote} color={brand.colors.ink} width={inner} height={wide ? 370 : story ? 1000 : height - 420} max={wide ? 84 : 124} min={36} weight={600} />
        <div style={{ display: 'flex', flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', width: inner }}>
          <FitText text={values.who} color={brand.colors.primary} width={wide ? 700 : inner} height={76} max={44} min={28} weight={700} />
          {!wide && <div style={{ display: 'flex', height: 28 }} />}
          <BrandMark brand={brand} color={brand.colors.ink} />
        </div>
      </div>
    )
  },
}
