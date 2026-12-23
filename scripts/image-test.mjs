// Exports every sample on the server and in real browsers, checks the pixel size, and measures how much they differ.
// Needs the site running:  pnpm build && pnpm start
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium, devices, firefox, webkit } from 'playwright'
import sharp from 'sharp'

const base = process.env.BASE_URL ?? 'http://localhost:3000'
const designs = ['headline', 'stamp', 'offer', 'quote']
const sizes = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920], wide: [1200, 630] }
const texts = ['short', 'long', 'icelandic']
let failed = 0
const skipped = []
const check = (ok, message) => { if (!ok) { failed++; console.log('FAIL', message) } }
const pixels = (png) => sharp(png).flatten({ background: '#fff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true })

const server = {}
await mkdir('output/server', { recursive: true })
const times = []
for (const text of texts) for (const design of designs) for (const [size, [w, h]] of Object.entries(sizes)) {
  const start = performance.now()
  const res = await fetch(`${base}/api/image-test/${design}/${size}?text=${text}`)
  const png = Buffer.from(await res.arrayBuffer())
  times.push(performance.now() - start)
  const key = `${text}-${design}-${size}`
  check(res.ok && res.headers.get('content-type') === 'image/png', `server ${key}: ${res.status}`)
  const meta = await sharp(png).metadata()
  check(meta.width === w && meta.height === h, `server ${key}: ${meta.width}x${meta.height}`)
  server[key] = await pixels(png)
  await writeFile(`output/server/${key}.png`, png)
}
times.sort((a, b) => a - b)
console.log(`server: ${times.length} images, middle time ${Math.round(times[times.length >> 1])} ms, slowest ${Math.round(times.at(-1))} ms`)

const runs = [['chrome', chromium, {}], ['firefox', firefox, {}], ['safari', webkit, {}], ['iphone', webkit, devices['iPhone 15']], ['android', chromium, devices['Pixel 7']]]
await Promise.all(runs.map(async ([name, engine, options]) => {
  let browser
  try { browser = await engine.launch() } catch (e) { skipped.push(name); console.log(`${name}: NOT RUN. ${e.message.replace(/\s+/g, ' ').slice(0, 300)}`); return }
  await mkdir(`output/${name}`, { recursive: true })
  const page = await (await browser.newContext(options)).newPage()
  const diffs = []
  const slow = []
  for (const text of texts) {
    await page.goto(`${base}/image-test?text=${text}&compare`, { waitUntil: 'load' })
    await page.waitForFunction(() => window.capturePost)
    for (const design of designs) for (const [size, [w, h]] of Object.entries(sizes)) {
      const key = `${text}-${design}-${size}`
      try {
        const start = performance.now()
        const url = await page.evaluate(([d, s]) => Promise.race([window.capturePost(d, s), new Promise((_, no) => setTimeout(() => no(new Error('took over 30 s')), 30000))]), [design, size])
        slow.push(performance.now() - start)
        const png = Buffer.from(url.split(',')[1], 'base64')
        await writeFile(`output/${name}/${key}.png`, png)
        const got = await pixels(png)
        if (got.info.width !== w || got.info.height !== h) { check(false, `${name} ${key}: ${got.info.width}x${got.info.height}`); continue }
        let off = 0
        const a = got.data, b = server[key].data
        for (let i = 0; i < a.length; i += 3) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 64) off++
        diffs.push([(off / (a.length / 3)) * 100, key])
      } catch (e) { check(false, `${name} ${key}: ${e.message.split('\n')[0]}`) }
    }
  }
  diffs.sort((x, y) => y[0] - x[0])
  slow.sort((x, y) => x - y)
  console.log(`${name}: ${diffs.length} compared, middle time ${Math.round(slow[slow.length >> 1])} ms, biggest differences:`, diffs.slice(0, 4).map(([d, k]) => `${k} ${d.toFixed(2)}%`).join(', '))
  await browser.close()
}))
console.log(failed ? `${failed} problems` : 'No problems found in what ran', skipped.length ? `(not run: ${skipped.join(', ')})` : '')
process.exitCode = failed || skipped.length ? 1 : 0
