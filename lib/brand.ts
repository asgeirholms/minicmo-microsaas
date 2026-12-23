import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import json from '@/brand/brand.json'
import { checkBrand } from '@/brand/schema'
import type { Brand } from './design'

export const root = process.cwd()

const checked = checkBrand(json)
if (!checked.brand) throw new Error(`Fix brand/brand.json, then run pnpm brand.\n${checked.errors.join('\n')}`)
export const brandFile = checked.brand

export async function getBrand(): Promise<Brand> {
  const { name, website, font, logo, logoHasName, colors, colorNames, voice, source } = brandFile
  const file = await readFile(path.join(root, 'brand', logo))
  const type = logo === 'logo.svg' ? 'image/svg+xml' : 'image/png'
  return { name, website, font, colors, colorNames, voice, source, logoHasName, logo: `data:${type};base64,${file.toString('base64')}` }
}
