import type { ReactElement } from 'react'
import { fitText, textWidth, type Fit, type Letters } from './fit-text'
import { logoSize } from './signature'
import type { SizeId } from './sizes'

export type Brand = {
  /** The name of its folder in brands/. */
  id: string
  name: string
  website: string
  font: string
  logo: string
  logoHasName?: boolean
  colors: { primary: string; accent: string; soft: string; ink: string; paper: string }
  colorNames: { primary: string; accent: string; soft: string; ink: string; paper: string }
  voice: { about: string; tone: string[]; do: string[]; avoid: string[] }
  source: string
  /** Where emails load the logo from, when that is not this site. */
  logoUrl?: string
  /** Its own photo on the sign-in page, in the public folder. */
  signInPhoto?: string
  letters: Letters
}

export type Field =
  | { id: string; label: string; type: 'text'; maxLength: number }
  | { id: string; label: string; type: 'photo' }
  | { id: string; label: string; type: 'choice'; options: string[] }

/** Where a photo sits in its box. x and y go from 0 (left, top) to 1 (right, bottom). Zoom 1 just fills the box. */
export type PhotoPlace = { naturalWidth: number; naturalHeight: number; x: number; y: number; zoom: number }

export type LookProps = {
  size: SizeId
  width: number
  height: number
  brand: Brand
  /** What the person filled in, by field id. */
  values: Record<string, string>
  /** By photo field id. Pass it on to <Photo>. */
  places?: Record<string, PhotoPlace>
}

export type PostDesign = {
  /** The same as the folder name. */
  id: string
  /** Lower numbers come first. */
  order?: number
  name: string
  /** Only for these brands. Leave it out when every brand may use the design. */
  brands?: string[]
  fields: Field[]
  sizes: SizeId[]
  Look: (props: LookProps) => ReactElement
}

type Box = Parameters<typeof fitText>[1]

/** Text that shrinks until it fits its box. The lines are fixed, so every export breaks them the same way. */
export function FitText({ text, color, letterSpacing, ...box }: Box & { text: string; color: string; letterSpacing?: number }) {
  const fit: Fit = fitText(text, box)
  return (
    <div data-fit={fit.fits ? 'yes' : 'no'} style={{ display: 'flex', flexDirection: 'column', width: box.width }}>
      {fit.lines.map((line, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            height: fit.size * fit.lineHeight,
            fontSize: fit.size,
            lineHeight: fit.lineHeight,
            fontWeight: fit.weight,
            color,
            whiteSpace: 'pre',
            letterSpacing: letterSpacing ? fit.size * letterSpacing : 0,
          }}
        >
          {line}
        </div>
      ))}
    </div>
  )
}

/** Size and position of the whole photo behind its box, in whole pixels so the browser and the export agree. */
export function photoRect(width: number, height: number, place: PhotoPlace) {
  const scale = Math.max(width / place.naturalWidth, height / place.naturalHeight) * place.zoom
  const full = { width: Math.max(width, Math.round(place.naturalWidth * scale)), height: Math.max(height, Math.round(place.naturalHeight * scale)) }
  return { ...full, left: Math.round((width - full.width) * place.x), top: Math.round((height - full.height) * place.y) }
}

/** The photo from the field with this id. It always fills the box, and staff can move and zoom it. */
export function Photo({ id, values, places, width, height }: Pick<LookProps, 'values'> & { id: string; places: LookProps['places']; width: number; height: number }) {
  const place = places?.[id]
  const rect = place && photoRect(width, height, place)
  return (
    <div data-photo={id} style={{ display: 'flex', position: 'relative', overflow: 'hidden', flexShrink: 0, width, height }}>
      {/* A plain img: the same markup has to work in the browser and in the server export. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={values[id]}
        alt=""
        width={rect?.width ?? width}
        height={rect?.height ?? height}
        style={rect ? { position: 'absolute', maxWidth: rect.width, ...rect } : { width, height, objectFit: 'cover' }}
      />
    </div>
  )
}

const graphemes = new Intl.Segmenter()

/** Splits a text into what the brand font can draw and what it cannot, such as emoji. Both the preview and the export draw only `text`. */
export function checkLetters(input: string, { letters }: Pick<Brand, 'letters'>) {
  let text = ''
  const missing = new Set<string>()
  for (const { segment } of graphemes.segment(input.normalize('NFC').replace(/\s+/g, ' '))) {
    if ([...segment].every((char) => char.codePointAt(0)! in letters[400])) text += segment
    else missing.add(segment)
  }
  return { text: text.replace(/ +/g, ' '), missing: [...missing] }
}

/** The logo, and the name unless the logo already shows it. Together they are never wider than `width`. */
export function BrandMark({ brand, color, width }: { brand: Brand; color: string; width: number }) {
  const natural = logoSize(brand.logo)
  const scale = Math.min(64 / natural.height, (brand.logoHasName ? Math.min(width, 320) : 180) / natural.width)
  const logo = { width: Math.round(natural.width * scale), height: Math.round(natural.height * scale) }
  // eslint-disable-next-line @next/next/no-img-element
  if (brand.logoHasName) return <img src={brand.logo} alt="" width={logo.width} height={logo.height} />
  const nameWidth = Math.min(width - logo.width - 18, Math.ceil(textWidth(brand.name, 34, 700, brand) * 1.03))
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={brand.logo} alt="" width={logo.width} height={logo.height} style={{ marginRight: 18 }} />
      <FitText brand={brand} text={brand.name} color={color} width={nameWidth} height={64} max={34} min={14} weight={700} />
    </div>
  )
}
