import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { fontList, type Weight } from './brand-schema'
import { brandFile, root } from './brand'
import type { Brand, PostDesign } from './design'
import { sizes, type SizeId } from './sizes'

type Font = { name: string; data: Buffer; weight: Weight; style: 'normal' }
const fonts = new Map<string, Promise<Font[]>>()

function loadFonts(brandId: string) {
  let found = fonts.get(brandId)
  if (!found) {
    found = Promise.all(
      fontList(brandFile(brandId)).map(async ({ name, weight, file }) => ({ name, weight, style: 'normal' as const, data: await readFile(path.join(root, 'brands', brandId, file)) })),
    )
    fonts.set(brandId, found)
  }
  return found
}

export async function renderPost(brand: Brand, design: PostDesign, size: SizeId, values: Record<string, string>) {
  const { width, height } = sizes[size]
  const fontFiles = await loadFonts(brand.id)
  return new ImageResponse(<design.Look size={size} width={width} height={height} brand={brand} values={values} />, {
    width,
    height,
    fonts: fontFiles,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
