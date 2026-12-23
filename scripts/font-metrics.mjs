// Saves how wide each letter is, so text is measured the same way on the server and in every browser.
import { readFileSync, writeFileSync } from 'node:fs'
import * as opentype from 'opentype.js'

const parse = opentype.parse ?? opentype.default.parse
const out = {}
for (const weight of [400, 600, 700]) {
  const widths = {}
  for (const subset of ['latin-ext', 'latin']) {
    const file = readFileSync(new URL(`../brand/fonts/figtree-${subset}-${weight}-normal.woff`, import.meta.url))
    const font = parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))
    for (let i = 0; i < font.glyphs.length; i++) {
      const glyph = font.glyphs.get(i)
      for (const code of glyph.unicodes ?? []) widths[code] = Math.round((glyph.advanceWidth / font.unitsPerEm) * 1000)
    }
  }
  out[weight] = widths
}
writeFileSync(new URL('../brand/font-metrics.json', import.meta.url), JSON.stringify(out))
console.log('Letters measured:', Object.keys(out[700]).length)
