import { readableOn } from '@/lib/colors'
import { FitText, Photo, type PostDesign } from '@/lib/design'

export const design: PostDesign = {
  id: 'headline',
  order: 10,
  name: 'Headline',
  sizes: ['square', 'portrait', 'story', 'wide'],
  fields: [
    { id: 'photo', label: 'Photo', type: 'photo' },
    { id: 'headline', label: 'Headline', type: 'text', maxLength: 60 },
    { id: 'small', label: 'Smaller text', type: 'text', maxLength: 60 },
  ],
  Look({ size, width, height, brand, values, places }) {
    const wide = size === 'wide'
    const pad = wide ? 52 : 64
    const panelWidth = wide ? 600 : width
    const panelHeight = wide ? height : size === 'story' ? 640 : 400
    const textWidth = panelWidth - pad * 2
    return (
      <div style={{ display: 'flex', flexDirection: wide ? 'row-reverse' : 'column', width, height, fontFamily: brand.font }}>
        <Photo id="photo" values={values} places={places} width={wide ? width - panelWidth : width} height={wide ? height : height - panelHeight} />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: size === 'story' ? 'flex-start' : 'center',
            width: panelWidth,
            height: panelHeight,
            padding: pad,
            background: brand.colors.primary,
          }}
        >
          <FitText brand={brand} text={values.headline} color={readableOn(brand.colors.primary, [brand.colors.paper, brand.colors.ink])} width={textWidth} height={wide ? 360 : 190} max={size === 'story' ? 110 : 92} min={40} weight={700} />
          <div style={{ display: 'flex', height: 22 }} />
          <FitText brand={brand} text={values.small} color={readableOn(brand.colors.primary, [brand.colors.soft, brand.colors.paper, brand.colors.ink])} width={textWidth} height={wide ? 124 : 64} max={42} min={26} weight={600} />
        </div>
      </div>
    )
  },
}
