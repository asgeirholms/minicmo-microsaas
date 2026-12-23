import type { ReactElement } from 'react'
import { fitText, type Fit } from './fit-text'
import type { SizeId } from './sizes'

export type Brand = {
  name: string
  website: string
  font: string
  logo: string
  colors: { primary: string; accent: string; soft: string; ink: string; paper: string }
  colorNames: { primary: string; accent: string; soft: string; ink: string; paper: string }
  voice: { about: string; tone: string[]; do: string[]; avoid: string[] }
  source: string
}

export type Field =
  | { id: string; label: string; type: 'text'; maxLength: number }
  | { id: string; label: string; type: 'photo' }
  | { id: string; label: string; type: 'choice'; options: string[] }

export type LookProps = { size: SizeId; width: number; height: number; brand: Brand; values: Record<string, string> }

export type PostDesign = {
  /** The same as the folder name. */
  id: string
  /** Lower numbers come first. */
  order?: number
  name: string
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

export function Photo({ src, width, height }: { src: string; width: number; height: number }) {
  // A plain img: the same markup has to work in the browser and in the server export.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={width} height={height} style={{ width, height, objectFit: 'cover' }} />
}

export function BrandMark({ brand, color, scale = 1 }: { brand: Brand; color: string; scale?: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={brand.logo} alt="" width={64 * scale} height={64 * scale} style={{ marginRight: 18 * scale }} />
      <div style={{ display: 'flex', fontSize: 34 * scale, fontWeight: 700, color }}>{brand.name}</div>
    </div>
  )
}
