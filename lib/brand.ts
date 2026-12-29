import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { brandFiles } from '@/brands'
import { checkBrand, type BrandFile } from './brand-schema'
import type { Brand } from './design'

export const root = process.cwd()

const files = new Map<string, BrandFile>()
for (const [id, json] of Object.entries(brandFiles)) {
  const { brand, errors } = checkBrand(json)
  if (!brand) throw new Error(`Fix brands/${id}/brand.json, then run pnpm brand.\n${errors.join('\n')}`)
  files.set(id, brand)
}

export const brandIds = [...files.keys()]
export const brandFile = (id: string) => files.get(id)!
export const brandNames = (ids: string[]) => ids.map((id) => ({ id, name: brandFile(id).name }))

/** Everything a page, a design or an email needs. Null when there is no such brand. It does not check who is asking. */
export async function getBrand(id: string): Promise<Brand | null> {
  const file = files.get(id)
  if (!file) return null
  const { name, website, font, logo, logoHasName, logoUrl, signInPhoto, colors, colorNames, voice, source } = file
  const folder = path.join(root, 'brands', id)
  const [picture, letters] = await Promise.all([readFile(path.join(folder, logo)), readFile(path.join(folder, 'font-metrics.json'), 'utf8')])
  const type = logo === 'logo.svg' ? 'image/svg+xml' : 'image/png'
  return { id, name, website, font, colors, colorNames, voice, source, logoHasName, logoUrl, signInPhoto, logo: `data:${type};base64,${picture.toString('base64')}`, letters: JSON.parse(letters) }
}

/** The brand for pages without one, such as sign-in. With more brands the site shows none of them there. */
export const siteBrand = async () => (brandIds.length === 1 ? getBrand(brandIds[0]) : null)

const only = brandIds.length === 1 ? `${brandFile(brandIds[0]).name} toolbox` : null
export const siteTitle = only ?? 'Toolbox'
/** Inside a sentence: "Sign in to the ...". */
export const siteName = only ?? 'toolbox'
