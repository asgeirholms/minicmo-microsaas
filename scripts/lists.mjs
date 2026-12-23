// Finds every design and scene, so a new folder shows up by itself. Runs before dev, build, test and typecheck.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const lists = [
  { dir: 'designs/posts', out: 'postDesigns', item: 'design', type: 'PostDesign', from: '@/lib/design' },
  { dir: 'designs/signatures', out: 'signatureDesigns', item: 'design', type: 'SignatureDesign', from: '@/lib/signature' },
  { dir: 'scenes', out: 'scenes', item: 'scene', type: 'Scene', from: '@/lib/scene' },
]

for (const { dir, out, item, type, from } of lists) {
  if (!existsSync(dir)) continue
  const ids = readdirSync(dir, { withFileTypes: true })
    .filter((f) => f.isDirectory() && ['index.tsx', 'index.ts'].some((name) => existsSync(`${dir}/${f.name}/${name}`)))
    .map((f) => f.name)
    .sort()
  for (const id of ids) if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error(`Rename the folder ${dir}/${id}: use small letters, numbers and dashes.`)
  const code = [
    '// Made by scripts/lists.mjs. Do not edit: add or remove a folder instead.',
    `import type { ${type} } from '${from}'`,
    ...ids.map((id, i) => `import { ${item} as item${i} } from './${id}'`),
    '',
    `const all: ${type}[] = [${ids.map((_, i) => `item${i}`).join(', ')}]`,
    `/** In the order of their "order" number, then by name. */`,
    `export const ${out} = all.sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.name.localeCompare(b.name, 'en'))`,
    '',
  ].join('\n')
  const file = `${dir}/index.ts`
  if (!existsSync(file) || readFileSync(file, 'utf8') !== code) writeFileSync(file, code)
}
