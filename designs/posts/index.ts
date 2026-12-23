// Made by scripts/lists.mjs. Do not edit: add or remove a folder instead.
import type { PostDesign } from '@/lib/design'
import { design as item0 } from './headline'
import { design as item1 } from './offer'
import { design as item2 } from './quote'
import { design as item3 } from './stamp'

const all: PostDesign[] = [item0, item1, item2, item3]
/** In the order of their "order" number, then by name. */
export const postDesigns = all.sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.name.localeCompare(b.name, 'en'))
