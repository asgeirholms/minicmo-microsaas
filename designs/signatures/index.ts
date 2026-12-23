// Made by scripts/lists.mjs. Do not edit: add or remove a folder instead.
import type { SignatureDesign } from '@/lib/signature'
import { design as item0 } from './colour-block'
import { design as item1 } from './with-logo'

const all: SignatureDesign[] = [item0, item1]
/** In the order of their "order" number, then by name. */
export const signatureDesigns = all.sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.name.localeCompare(b.name, 'en'))
