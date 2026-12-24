import { readFileSync } from 'node:fs'
import { brandFiles } from '@/brands'
import { checkBrand } from '@/lib/brand-schema'
import type { Brand } from '@/lib/design'

export const svg = (attributes: string) => `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" ${attributes}></svg>`)}`

/** Every brand in the project, with a square logo. The tests must also pass after you change the brands. */
export const brands: Brand[] = Object.entries(brandFiles).map(([id, json]) => ({
  ...checkBrand(json).brand!,
  id,
  logo: svg('viewBox="0 0 30 30"'),
  letters: JSON.parse(readFileSync(`brands/${id}/font-metrics.json`, 'utf8')),
}))
export const brand = brands[0]
