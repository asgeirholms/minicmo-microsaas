// Makes every design in every size with short, longest and Icelandic text, and checks the type and pixel size.
// Needs the site running with IMAGE_TEST=on in .env.local.
import { readdirSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const base = process.env.BASE_URL ?? 'http://localhost:3000'
const designs = readdirSync('designs/posts', { withFileTypes: true }).filter((f) => f.isDirectory()).map((f) => f.name)
const sizes = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920], wide: [1200, 630] }
const brands = readdirSync('brands', { withFileTypes: true }).filter((f) => f.isDirectory()).map((f) => f.name)
const texts = ['short', 'long', 'icelandic']
let failed = 0
const check = (ok, message) => { if (!ok) { failed++; console.log('FAIL', message) } }

await mkdir('output/server', { recursive: true })
const times = []
for (const brand of brands) for (const text of texts) for (const design of designs) for (const [size, [w, h]] of Object.entries(sizes)) {
  const start = performance.now()
  const res = await fetch(`${base}/api/image-test/${design}/${size}?brand=${brand}&text=${text}`)
  const png = Buffer.from(await res.arrayBuffer())
  times.push(performance.now() - start)
    if (res.status === 404) continue // this design is not for this brand
  const key = `${brand}-${text}-${design}-${size}`
  check(res.ok && res.headers.get('content-type') === 'image/png', `server ${key}: ${res.status}`)
  const meta = await sharp(png).metadata()
  check(meta.width === w && meta.height === h, `server ${key}: ${meta.width}x${meta.height}`)
  await writeFile(`output/server/${key}.png`, png)
}
times.sort((a, b) => a - b)
console.log(`server: ${times.length} images, middle time ${Math.round(times[times.length >> 1])} ms, slowest ${Math.round(times.at(-1))} ms`)

console.log(failed ? `${failed} problems` : 'Every picture has the right type and size. Now look at them in output/server.')
process.exitCode = failed ? 1 : 0
