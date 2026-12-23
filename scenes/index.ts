// Made by scripts/lists.mjs. Do not edit: add or remove a folder instead.
import type { Scene } from '@/lib/scene'
import { scene as item0 } from './counter'
import { scene as item1 } from './kitchen'
import { scene as item2 } from './outdoors'
import { scene as item3 } from './studio'

const all: Scene[] = [item0, item1, item2, item3]
/** In the order of their "order" number, then by name. */
export const scenes = all.sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.name.localeCompare(b.name, 'en'))
