import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import brandFile from '@/brand/brand.json'
import type { Brand } from './design'

export const root = process.cwd()

export async function getBrand(): Promise<Brand> {
  const logo = await readFile(path.join(root, 'brand/logo.svg'))
  return { ...brandFile, logo: `data:image/svg+xml;base64,${logo.toString('base64')}` }
}
