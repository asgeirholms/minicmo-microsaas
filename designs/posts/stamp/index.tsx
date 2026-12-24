import { readableOn } from '@/lib/colors'
import { Photo, type PostDesign } from '@/lib/design'
import { fitText, textWidth } from '@/lib/fit-text'

export const design: PostDesign = {
  id: 'stamp',
  order: 20,
  name: 'Photo with stamp',
  sizes: ['square', 'portrait', 'story', 'wide'],
  fields: [
    { id: 'photo', label: 'Photo', type: 'photo' },
    { id: 'stamp', label: 'Stamp text', type: 'text', maxLength: 24 },
    { id: 'corner', label: 'Stamp corner', type: 'choice', options: ['Left', 'Right'] },
  ],
  Look({ size, width, height, brand, values, places }) {
    const edge = size === 'wide' ? 40 : 56
    const top = size === 'story' ? 270 : edge // stories keep the top free for the app's own buttons
    const fit = fitText(values.stamp, { brand, width: width - edge * 2 - 88, height: 100, max: 84, min: 24, weight: 700 })
    const stampWidth = Math.ceil(textWidth(fit.lines[0] ?? '', fit.size, 700, brand) * 1.02) + 88
    return (
      <div style={{ display: 'flex', position: 'relative', width, height, fontFamily: brand.font }}>
        <Photo id="photo" values={values} places={places} width={width} height={height} />
        {values.stamp.trim() && (
          <div
            data-fit={fit.fits && fit.lines.length === 1 ? 'yes' : 'no'}
            style={{
              display: 'flex',
              position: 'absolute',
              top,
              left: values.corner === 'Right' ? width - edge - stampWidth : edge,
              width: stampWidth,
              justifyContent: 'center',
              padding: '26px 0',
              borderRadius: 18,
              background: brand.colors.accent,
              color: readableOn(brand.colors.accent, [brand.colors.ink, brand.colors.paper]),
              fontSize: fit.size,
              lineHeight: 1.12,
              fontWeight: 700,
              whiteSpace: 'pre',
            }}
          >
            {fit.lines.join(' ')}
          </div>
        )}
      </div>
    )
  },
}
